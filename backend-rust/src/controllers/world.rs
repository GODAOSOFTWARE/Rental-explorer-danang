//! Контроллер реального времени 3D-мира (Axum WebSocket + Tokio broadcast).
//!
//! Сервер валидирует UID, имя сцены и ограничивает координаты (`clamp_coord`)
//! от `NaN` и выхода за границы уровня.

use crate::models::{WorldClientIntent, WorldPlayerState};
use crate::services::security::{clamp_coord, now_millis, sanitize_uid};
use crate::state::AppState;
use axum::extract::ws::{Message, WebSocket, WebSocketUpgrade};
use axum::extract::State;
use axum::response::{IntoResponse, Json};
use futures_util::{SinkExt, StreamExt};
use serde_json::json;

/// `GET /api/world/players` — HTTP-снимок всех активных игроков 3D-мира.
pub async fn list_players(State(state): State<AppState>) -> impl IntoResponse {
    let players: Vec<WorldPlayerState> = state
        .store
        .read()
        .map(|g| g.world_players.values().cloned().collect())
        .unwrap_or_default();
    Json(json!({ "data": players }))
}

/// `GET /api/ws/world` — повышение соединения до WebSocket для синхронизации координат игроков.
///
/// Принимаемые сообщения клиента: `join`, `move`, `ping`.
/// Исходящие события сервера: `snapshot`, `player_moved`, `player_left`, `pong`.
pub async fn ws_upgrade(
    ws: WebSocketUpgrade,
    State(state): State<AppState>,
) -> impl IntoResponse {
    ws.on_upgrade(move |socket| handle_world_socket(socket, state))
}

async fn handle_world_socket(socket: WebSocket, state: AppState) {
    let (mut sender, mut receiver) = socket.split();
    let mut rx = state.world_tx.subscribe();
    let mut connected_uid: Option<String> = None;

    let snapshot: Vec<WorldPlayerState> = state
        .store
        .read()
        .map(|g| g.world_players.values().cloned().collect())
        .unwrap_or_default();
    if let Ok(text) = serde_json::to_string(&json!({ "type": "snapshot", "players": snapshot })) {
        let _ = sender.send(Message::Text(text)).await;
    }

    let send_task = tokio::spawn(async move {
        while let Ok(msg) = rx.recv().await {
            if sender.send(Message::Text(msg)).await.is_err() {
                break;
            }
        }
    });

    while let Some(Ok(frame)) = receiver.next().await {
        let Message::Text(raw) = frame else {
            continue;
        };
        let Ok(intent) = serde_json::from_str::<WorldClientIntent>(&raw) else {
            continue;
        };
        match intent {
            WorldClientIntent::Join {
                uid,
                display_name,
                scene,
            } => {
                let Some(clean_uid) = sanitize_uid(&uid) else {
                    continue;
                };
                let clean_name: String = display_name.trim().chars().take(60).collect();
                let clean_scene = match scene.as_str() {
                    "le_am_street" | "building_cutaway" | "interior_tour" => scene,
                    _ => "le_am_street".into(),
                };
                let player = WorldPlayerState {
                    uid: clean_uid.clone(),
                    display_name: if clean_name.is_empty() {
                        "Guest".into()
                    } else {
                        clean_name
                    },
                    scene: clean_scene,
                    x: 0.0,
                    y: 1.7,
                    z: 14.0,
                    yaw: 0.0,
                    updated_at_ms: now_millis(),
                };
                if let Ok(mut g) = state.store.write() {
                    if g.world_players.len() > 200 {
                        g.world_players.clear();
                    }
                    g.world_players.insert(clean_uid.clone(), player.clone());
                }
                connected_uid = Some(clean_uid);
                if let Ok(out) =
                    serde_json::to_string(&json!({ "type": "player_moved", "player": player }))
                {
                    let _ = state.world_tx.send(out);
                }
            }
            WorldClientIntent::Move {
                uid,
                scene,
                x,
                y,
                z,
                yaw,
            } => {
                let Some(clean_uid) = sanitize_uid(&uid) else {
                    continue;
                };
                let clean_scene = match scene.as_str() {
                    "le_am_street" | "building_cutaway" | "interior_tour" => scene,
                    _ => "le_am_street".into(),
                };
                let updated = if let Ok(mut g) = state.store.write() {
                    let entry = g.world_players.entry(clean_uid.clone()).or_insert_with(|| {
                        WorldPlayerState {
                            uid: clean_uid.clone(),
                            display_name: "Guest".into(),
                            scene: clean_scene.clone(),
                            x: 0.0,
                            y: 1.7,
                            z: 14.0,
                            yaw: 0.0,
                            updated_at_ms: now_millis(),
                        }
                    });
                    entry.scene = clean_scene;
                    entry.x = clamp_coord(x, -200.0, 200.0);
                    entry.y = clamp_coord(y, -10.0, 60.0);
                    entry.z = clamp_coord(z, -200.0, 200.0);
                    entry.yaw = clamp_coord(yaw, -6.3, 6.3);
                    entry.updated_at_ms = now_millis();
                    Some(entry.clone())
                } else {
                    None
                };
                connected_uid = Some(clean_uid);
                if let Some(player) = updated {
                    if let Ok(out) =
                        serde_json::to_string(&json!({ "type": "player_moved", "player": player }))
                    {
                        let _ = state.world_tx.send(out);
                    }
                }
            }
            WorldClientIntent::Ping => {
                let _ = state.world_tx.send(r#"{"type":"pong"}"#.to_string());
            }
        }
    }

    if let Some(uid) = connected_uid {
        if let Ok(mut g) = state.store.write() {
            g.world_players.remove(&uid);
        }
        if let Ok(out) = serde_json::to_string(&json!({ "type": "player_left", "uid": uid })) {
            let _ = state.world_tx.send(out);
        }
    }
    send_task.abort();
}

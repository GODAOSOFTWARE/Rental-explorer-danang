import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { LogOut, UserCheck, Users, X } from 'lucide-react';
import {
  DEFAULT_CHARACTER_DRAFT,
  HAIR_COLORS,
  OUTFIT_COLORS,
  SKIN_TONES,
  type AccessoryId,
  type CharacterDraft,
  type HairStyleId,
} from '@/src/entities/character/model/types';
import { buildAvatar3D, type AvatarRig } from '@/src/shared/lib/three/buildAvatar3D';
import { useFirebaseAuth } from '@/src/app/providers/FirebaseAuthProvider';
import { useI18n } from '@/src/shared/lib/i18n';
import type { ApartmentRecord } from '@/src/entities/apartment/model/types';

interface CharacterCreatorModalProps {
  open: boolean;
  apartments: ApartmentRecord[];
  onClose: () => void;
}

const HAIR_OPTIONS: HairStyleId[] = ['short', 'long', 'bob', 'cap'];
const ACCESSORY_OPTIONS: AccessoryId[] = ['none', 'glasses', 'tote'];

export function CharacterCreatorModal({ open, apartments, onClose }: CharacterCreatorModalProps) {
  const { lang, t } = useI18n();
  const { user, myCharacter, myPhone, savedCharacters, authError, signInGoogle, signOutUser, saveCharacter } =
    useFirebaseAuth();

  const [draft, setDraft] = useState<CharacterDraft>(DEFAULT_CHARACTER_DRAFT);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const previewRef = useRef<HTMLDivElement | null>(null);
  const rigRef = useRef<AvatarRig | null>(null);

  // Sync draft when saved profile loads
  useEffect(() => {
    if (!open) return;
    if (myCharacter) {
      setDraft({
        displayName: myCharacter.displayName,
        nationality: myCharacter.nationality,
        phone: myPhone,
        apartmentCode: myCharacter.apartmentCode ?? apartments[0]?.code ?? '201',
        skinTone: myCharacter.skinTone,
        hairColor: myCharacter.hairColor,
        outfitColor: myCharacter.outfitColor,
        hairStyle: myCharacter.hairStyle,
        accessory: myCharacter.accessory,
      });
    } else if (user?.displayName && !draft.displayName) {
      setDraft((prev) => ({ ...prev, displayName: user.displayName ?? '' }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, myCharacter, myPhone, user?.displayName]);

  // Mount live 3D rotating avatar turntable preview
  useEffect(() => {
    const el = previewRef.current;
    if (!open || !el) return;

    const w = Math.max(el.clientWidth, 1);
    const h = Math.max(el.clientHeight, 1);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xeef2f6);

    const camera = new THREE.PerspectiveCamera(34, w / h, 0.1, 30);
    camera.position.set(0, 1.32, 3.35);
    camera.lookAt(0, 0.92, 0);

    const hemi = new THREE.HemisphereLight(0xf5f9ff, 0x94a3b8, 1.25);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xfff4df, 1.6);
    key.position.set(3, 4, 4);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x93c5fd, 0.7);
    rim.position.set(-3, 2, -3);
    scene.add(rim);

    // Travertine circular turntable plinth
    const plinth = new THREE.Mesh(
      new THREE.CylinderGeometry(0.72, 0.76, 0.12, 32),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5, metalness: 0.08 }),
    );
    plinth.position.y = -0.06;
    scene.add(plinth);

    const rig = buildAvatar3D({
      skinTone: draft.skinTone,
      hairColor: draft.hairColor,
      outfitColor: draft.outfitColor,
      hairStyle: draft.hairStyle,
      accessory: draft.accessory,
    });
    scene.add(rig.group);
    rigRef.current = rig;

    let dragging = false;
    let lastX = 0;
    let rotY = 0.28;
    let rafId = 0;

    const onDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      rotY += (e.clientX - lastX) * 0.012;
      lastX = e.clientX;
    };
    const onUp = () => {
      dragging = false;
    };

    const dom = renderer.domElement;
    dom.style.cursor = 'grab';
    dom.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    const resizeObs = new ResizeObserver(() => {
      const nw = Math.max(el.clientWidth, 1);
      const nh = Math.max(el.clientHeight, 1);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    });
    resizeObs.observe(el);

    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      if (!dragging) rotY += 0.006;
      rig.group.rotation.y = rotY;
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObs.disconnect();
      dom.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      rig.dispose();
      rigRef.current = null;
      plinth.geometry.dispose();
      (plinth.material as THREE.Material).dispose();
      renderer.dispose();
      if (dom.parentElement === el) el.removeChild(dom);
    };
    // Mount preview once per open toggle
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Live update avatar appearance without tearing down canvas
  useEffect(() => {
    rigRef.current?.updateAppearance({
      skinTone: draft.skinTone,
      hairColor: draft.hairColor,
      outfitColor: draft.outfitColor,
      hairStyle: draft.hairStyle,
      accessory: draft.accessory,
    });
  }, [draft.skinTone, draft.hairColor, draft.outfitColor, draft.hairStyle, draft.accessory]);

  if (!open) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    setFeedback(null);
    try {
      await saveCharacter(draft, lang);
      setFeedback({ kind: 'ok', text: t('char.saved') });
    } catch (err) {
      setFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message.slice(0, 140) : 'Save error',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="char-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[92vh] overflow-y-auto bg-white border border-slate-200 rounded-2xl shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-200 sticky top-0 bg-white z-10">
          <div>
            <h2 id="char-modal-title" className="text-base sm:text-lg font-bold text-slate-900">
              {t('char.title')}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">{t('char.subtitle')}</p>
          </div>
          <div className="flex items-center gap-2">
            {user && (
              <button
                type="button"
                onClick={() => void signOutUser()}
                className="h-8 px-2.5 flex items-center gap-1.5 text-xs font-medium text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{t('char.signOutBtn')}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="h-8 w-8 flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-[300px_1fr] gap-6 p-6">
          {/* Left: Interactive 3D Avatar Preview */}
          <div className="flex flex-col gap-3">
            <div ref={previewRef} className="w-full h-[320px] rounded-xl overflow-hidden border border-slate-200 bg-[#eef2f6]" />
            <p className="text-[11px] text-slate-500 text-center">
              {lang === 'ru' ? 'Потяните, чтобы повернуть 3D-аватар' : lang === 'vi' ? 'Kéo để xoay nhân vật 3D' : 'Drag to rotate your 3D avatar'}
            </p>
            {user && (
              <div className="flex items-center gap-2 px-3 py-2 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-800">
                <UserCheck className="w-4 h-4 shrink-0" />
                <span className="truncate">{user.email}</span>
              </div>
            )}
          </div>

          {/* Right: Customization Form & DB Directory */}
          <form onSubmit={(e) => void handleSave(e)} className="space-y-4">
            {!user && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 bg-blue-50 border border-blue-200 rounded-xl">
                <p className="text-xs text-slate-700 leading-relaxed">{t('char.signInPrompt')}</p>
                <button
                  type="button"
                  onClick={() => void signInGoogle()}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#0F52BA] rounded-lg hover:bg-[#0B3E8C] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {t('char.signInBtn')}
                </button>
              </div>
            )}

            {authError && <p className="text-xs text-red-600">{authError}</p>}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">{t('char.name')}</label>
                <input
                  type="text"
                  maxLength={80}
                  value={draft.displayName}
                  onChange={(e) => setDraft((p) => ({ ...p, displayName: e.target.value }))}
                  placeholder="Alex / Minh"
                  className="w-full h-9 px-3 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F52BA]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">{t('char.nationality')}</label>
                <input
                  type="text"
                  maxLength={60}
                  value={draft.nationality}
                  onChange={(e) => setDraft((p) => ({ ...p, nationality: e.target.value }))}
                  className="w-full h-9 px-3 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F52BA]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">{t('char.phone')}</label>
                <input
                  type="text"
                  maxLength={40}
                  value={draft.phone}
                  onChange={(e) => setDraft((p) => ({ ...p, phone: e.target.value }))}
                  placeholder="@telegram / +84..."
                  className="w-full h-9 px-3 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F52BA]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">{t('tour.unitLabel')}</label>
                <select
                  value={draft.apartmentCode}
                  onChange={(e) => setDraft((p) => ({ ...p, apartmentCode: e.target.value }))}
                  className="w-full h-9 px-3 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F52BA]"
                >
                  {apartments.map((apt) => (
                    <option key={apt.id} value={apt.code}>
                      {apt.code} · {apt.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Color Swatches */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
              <div>
                <div className="text-xs font-medium text-slate-700 mb-1.5">{t('char.skin')}</div>
                <div className="flex flex-wrap gap-1.5">
                  {SKIN_TONES.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setDraft((p) => ({ ...p, skinTone: c }))}
                      className={`w-7 h-7 rounded-full border-2 cursor-pointer ${draft.skinTone === c ? 'border-[#0F52BA] scale-110' : 'border-slate-200'}`}
                      style={{ backgroundColor: c }}
                      aria-label={c}
                    />
                  ))}
                </div>
              </div>
              <div>
                <div className="text-xs font-medium text-slate-700 mb-1.5">{t('char.hair')}</div>
                <div className="flex flex-wrap gap-1.5">
                  {HAIR_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setDraft((p) => ({ ...p, hairColor: c }))}
                      className={`w-7 h-7 rounded-full border-2 cursor-pointer ${draft.hairColor === c ? 'border-[#0F52BA] scale-110' : 'border-slate-200'}`}
                      style={{ backgroundColor: c }}
                      aria-label={c}
                    />
                  ))}
                </div>
              </div>
              <div>
                <div className="text-xs font-medium text-slate-700 mb-1.5">{t('char.outfit')}</div>
                <div className="flex flex-wrap gap-1.5">
                  {OUTFIT_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setDraft((p) => ({ ...p, outfitColor: c }))}
                      className={`w-7 h-7 rounded-full border-2 cursor-pointer ${draft.outfitColor === c ? 'border-[#0F52BA] scale-110' : 'border-slate-200'}`}
                      style={{ backgroundColor: c }}
                      aria-label={c}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Style selectors */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div className="text-xs font-medium text-slate-700 mb-1.5">{t('char.hairStyle')}</div>
                <div className="flex flex-wrap gap-1.5">
                  {HAIR_OPTIONS.map((hs) => (
                    <button
                      key={hs}
                      type="button"
                      onClick={() => setDraft((p) => ({ ...p, hairStyle: hs }))}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer capitalize ${
                        draft.hairStyle === hs
                          ? 'bg-[#0F52BA] text-white border-[#0F52BA]'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {hs}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <div className="text-xs font-medium text-slate-700 mb-1.5">{t('char.accessory')}</div>
                <div className="flex flex-wrap gap-1.5">
                  {ACCESSORY_OPTIONS.map((acc) => (
                    <button
                      key={acc}
                      type="button"
                      onClick={() => setDraft((p) => ({ ...p, accessory: acc }))}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer capitalize ${
                        draft.accessory === acc
                          ? 'bg-[#0F52BA] text-white border-[#0F52BA]'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {acc}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {feedback && (
              <div
                className={`px-3 py-2 rounded-lg text-xs border ${
                  feedback.kind === 'ok'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-red-50 border-red-200 text-red-800'
                }`}
              >
                {feedback.text}
              </div>
            )}

            <button
              type="submit"
              disabled={!user || saving}
              className="w-full py-2.5 text-sm font-semibold text-white bg-[#0F52BA] rounded-lg hover:bg-[#0B3E8C] disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              {saving ? '...' : t('char.save')}
            </button>

            {/* Saved characters directory */}
            {savedCharacters.length > 0 && (
              <div className="pt-4 border-t border-slate-200">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-2">
                  <Users className="w-3.5 h-3.5 text-[#0F52BA]" />
                  <span>
                    {t('char.directory')} ({savedCharacters.length})
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {savedCharacters.map((c) => (
                    <div key={c.uid} className="flex items-center gap-2.5 p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs">
                      <span className="w-6 h-6 rounded-full shrink-0 border border-white shadow-sm" style={{ backgroundColor: c.outfitColor }} />
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-900 truncate">{c.displayName}</div>
                        <div className="text-slate-500 truncate">
                          {c.nationality} · {c.apartmentCode ?? '—'}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}

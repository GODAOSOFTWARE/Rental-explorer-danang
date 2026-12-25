# 3D Asset Packs Folder (`/src/assets/packs/`)

Положите сюда папку с готовым ассетом из Blender или маркетплейса, чтобы автоматически подменить целевой слот в 3D-локации `198 Lê Ấm`:

```text
src/assets/packs/
  house-garage/
    pack.json            # опциональный манифест (name, slot, scale, rotationY, offsetY)
    model.glb            # готовая модель со встроенными материалами (или .gltf)
    wall_albedo.jpg      # опциональные внешние PBR-карты (albedo/basecolor, normal, roughness, metalness, ao)
    wall_normal.png
    wall_roughness.png
```

## Поддерживаемые слоты (`slot`)
- `hero-house` — основной дом `198 Lê Ấm`
- `garage` — гараж напротив
- `neighbor-right` — соседний дом справа (`+X`)
- `street-vehicle` — автомобиль у дома

## Режимы работы
1. **Полная замена («модель + материалы»)** — если в папке есть `.glb` или `.gltf`.
2. **Привязка PBR-карт к базовому слоту** — если в папке лежат только текстурные карты (`*_albedo`, `*_normal`, `*_roughness`, `*_metalness`, `*_ao`).
3. **Обязательный fallback на Blender Clay** — при любой ошибке загрузки или битом файле слот автоматически возвращается в эталонный режим Blender Clay без падения сцены.

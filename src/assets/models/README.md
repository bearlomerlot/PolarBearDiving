# Marine 3D `.glb` Models Drop-In Folder

將對應檔名的 `.glb` 模型放入此資料夾，再執行：
```powershell
npm.cmd run build:singlefile
```
Vite 會自動將所有 `.glb` 以 Base64 內嵌進 `dist-standalone/index.html`（並可複製為桌面 `Scuba360_Share_Mobile.html`），完全離線可用。

## 建議檔名與規格上限（手機／平板安全預算）

### 5 種魚類（頭朝 `+X`、背朝 `+Y`）
- `fish_chromis.glb` (<= 450 tris, 256x256)
- `fish_angelfish.glb` (<= 1,200 tris, 512x512)
- `fish_butterfly.glb` (<= 1,000 tris, 512x512)
- `fish_lionfish.glb` (<= 1,800 tris, 512x512)
- `fish_glassfish.glb` (<= 450 tris, 256x256)

### 5 種不同顏色珊瑚（原點位於底部 `Y=0`）
- `coral_staghorn_orange.glb` (<= 1,500 tris, 512x512)
- `coral_brain_yellow.glb` (<= 1,200 tris, 512x512)
- `coral_seafan_pink.glb` (<= 1,200 tris, 512x512)
- `coral_table_teal.glb` (<= 1,500 tris, 512x512)
- `coral_anemone_purple.glb` (<= 1,400 tris, 512x512)

### 其他海洋生物（頭朝 `+X`、背朝 `+Y`）
- `manta_ray.glb` (<= 3,000 tris, 512x512，可含 `Wing_L` / `Wing_R` 節點)
- `reef_shark.glb` (<= 2,800 tris, 512x512，可含 `Tail` 節點)
- `moray_eel.glb` (<= 2,200 tris, 512x512)
- `nudibranch.glb` (<= 1,800 tris, 512x512)

### 海底岩石與沙地（原點位於底部 `Y=0`）
- `seabed_rock.glb` (<= 3,500 tris, 512x512)
- `seabed_sand.glb` (<= 4,000 tris, 512x512)

*(潛水員 `src/assets/diver.glb` 與海龜 `src/assets/turtle.glb` 位於上一層 `src/assets/`。)*

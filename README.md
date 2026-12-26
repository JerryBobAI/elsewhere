# Elsewhere · 此刻，在别处

转动地球，找一个想停留的地方。推开东京的窗听雨，坐在峡湾木屋的炉火旁，或者去江南的屋檐下听一会儿虫鸣。

**[下载离线版 Elsewhere.html](https://github.com/JerryBobAI/elsewhere/raw/refs/heads/main/Elsewhere.html)** · 约 22 MiB · 无需安装或注册

下载后用电脑浏览器打开文件，点一个地点开启声音。如果浏览器显示的是源码，请先将文件保存为 `Elsewhere.html`，再从本地打开。

![Elsewhere 首页，地球仪和东京雨夜、峡湾木屋、江南夏日三个空景](docs/overview.webp)

## 从哪里开始

- **听一场雨**　选「东京雨夜」，左右拖动窗把手，听窗外的雨声和远处电车声怎样变化。
- **选一个坐标**　旋转地球，滚轮放大，轻点地表试听。也可以打开「地球选点」输入经纬度。离线地图会匹配城市、林地、农田、远洋、冰雪、高山、草地、荒漠或湖泽。
- **留住一个时刻**　切换昼夜和晴雨雪，点爱心收藏。下次点地球上的金色爱心或地名，回到保存时的天气。数字表示这里有多个时刻可选。
- **寄给朋友**　下载一张明信片，或把互动邀请 HTML 发给朋友。对方可以离线打开、换个天气，再寄回来。

轻点画面空白处或按 `I` 切换沉浸模式。按 `Esc` 恢复控件或返回地球。

## 画面、声音与隐私

场景由 AI 构景、局部动效、录音和浏览器合成声组成。地图提供地理参照，画面与声音是对环境的想象，不能作为当地的实时观测。海岸、小岛和复杂地形可能匹配不准。

- 仓库不包含个人照片或预置人物。可在个人设置中导入自己的透明 PNG 坐姿图或动作图集。人物、签名和收藏保存在本机浏览器，清理浏览器数据或移动文件可能影响恢复。
- 自由选点的**收藏版明信片会显示地名和精确坐标**。分享版隐去地点，请在发送前检查自己写入的寄语和签名。互动邀请不携带个人图集、签名或自由选点的原坐标。
- 普通选点离线运行。「我在这里」由你决定是否授权定位。若另行勾选天气同步，会向 [Open-Meteo](https://open-meteo.com/) 发送保留一位小数的经纬度。

## 本地开发

使用 Python 3 构建。安装 WebP 工具 `cwebp` 可减小输出体积。常规构建使用仓库内的资源，无需下载原始地理数据。

```sh
git clone https://github.com/JerryBobAI/elsewhere.git
cd elsewhere
python3 scripts/build.py
```

用浏览器打开根目录生成的 `Elsewhere.html`。页面入口在 `src/index.html`，场景在 `src/scenes/`，交互和分享在 `src/ui/`。修改源文件后重新构建。

运行离线浏览器检查需要 Node.js 和 Playwright。

```sh
npm install --no-save --package-lock=false playwright
npx playwright install chromium
node tests/check-public.cjs
node tests/check-cover.cjs
node tests/check-point-share.cjs
```

更多检查见 [tests](tests/)。数据来源、加工方式与署名见 [素材与数据说明](CREDITS.md)。

# Elsewhere · 此刻，在别处

转动地球，找一个想停留的地方。推开东京的窗听雨，坐在峡湾木屋的炉火旁，或者去江南的屋檐下听一会儿虫鸣。

**[使用配套素材构建网页版或单文件离线版](#构建)**

本仓库提供程序源码、构建脚本和素材校验清单。当前版本不提供场景图片、声音、视频或离线成品下载。运行完整应用需要另备匹配的素材包。

![Elsewhere 首页，地球、旅行短片入口、精选声景和梦想住所](docs/overview.webp)

## 从哪里开始

- **制作一段旅行短片**　点首页场记板，浏览 45 秒预览，替换中间的镜头后下载。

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

## 构建

需要 Python 3.10+ 和 WebP 工具 `cwebp`。先取得与 `assets.sha256` 匹配、获准使用的素材包。解压到项目根目录，得到与 `src/` 平级的 `assets/`。不要将素材目录提交到 Git。网页构建会拒绝缺失、混用或额外添加的素材。

```sh
python3 scripts/build_web.py
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist/web
```

打开 [本地网页](http://127.0.0.1:8000/)。更新源码后重新构建。Cloudflare Pages 的静态文件目录为 `dist/web`，构建环境需提供 `cwebp`。也可以在本地构建后只部署此目录。

默认所有资源同站加载。若有 R2 自定义域名，构建时指定公开素材地址，例如 `ASSET_BASE_URL=https://media.example.com/v1/ python3 scripts/build_web.py`。将 `dist/media` 内的文件按相对路径放到该前缀下，网站仍只使用 `dist/web`。设置正确的图片、音频和视频 MIME 类型，包括 `.mp4` 的 `video/mp4` 及 `.m4s` 的 `video/iso.segment`。允许站点来源跨域 GET 和 HEAD。更新素材时可换版本前缀。不要把密钥放在公开地址中。

单文件离线版用 `python3 scripts/build.py` 生成。用电脑浏览器打开根目录的 `Elsewhere.html`。该文件按需生成，不进入 Git。互动邀请仍是可以单独打开的 HTML。

运行离线浏览器检查需要 Node.js 和 Playwright。

```sh
npm install --no-save --package-lock=false playwright
npx playwright install chromium
node tests/check-web.cjs
node tests/check-public.cjs
node tests/check-cover.cjs
node tests/check-point-share.cjs
```

更多检查见 [tests](tests/)。数据来源、加工方式与署名见 [素材与数据说明](CREDITS.md)。

# 素材与数据说明

## 地球与地点

- 地表来自 NASA Earth Observatory / NASA GSFC 的 [Blue Marble Next Generation，2004 年 8 月](https://portal.nccs.nasa.gov/datashare/g6dev/BMNG/world.200408.3x21600x10800.jpg)，城市夜光来自 [Black Marble，2016 年](https://portal.nccs.nasa.gov/datashare/g6dev/BMNG/BlackMarble_2016_3km.jpg)。图片缩放为 WebP，显示时调整海色、光照与亮度。参见 [NASA 媒体使用说明](https://www.nasa.gov/nasa-brand-center/images-and-media/)。
- 太阳位置计算参考 [NOAA 太阳位置近似算法](https://gml.noaa.gov/grad/solcalc/solareqns.PDF)。
- 地名和区域参照取自 Natural Earth 的 [Populated Places](https://www.naturalearthdata.com/downloads/10m-cultural-vectors/10m-populated-places/) 和 [Physical Labels](https://www.naturalearthdata.com/downloads/10m-physical-vectors/10m-physical-labels/)，参见[公共领域声明](https://www.naturalearthdata.com/about/terms-of-use/)。区域范围用于标注地名，不代表行政边界。
- 环境分类使用 NSF NCAR / UCAR 的 [WRF Preprocessing System 静态地理数据](https://www2.mmm.ucar.edu/wrf/users/download/get_sources_wps_geog.html)，包括 [MODIS IGBP Noah 修订地表分类（含湖泊）](https://www2.mmm.ucar.edu/wrf/src/wps_files/modis_landuse_20class_30s_with_lakes.tar.bz2) 和 [5 角分地形](https://www2.mmm.ucar.edu/wrf/src/wps_files/topo_5m.tar.bz2)。参见 [UCAR 数据条款](https://www.ucar.edu/terms-of-use/data) 和 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。本项目将地表类别合并、降采样和压缩，保留较细城市栅格，结合海拔推断部分高山。派生数据位于 `src/scenes/cover.js`，处理步骤见 [build_cover.py](scripts/build_cover.py)。地表和地形数据不代表当前实况。

## 画面与声音

场景底图采用 AI 生成。地理环境类别与画面之间的映射为艺术处理。

东京雨声和电车声使用 ezwa 在 PDSounds 发布的公有领域录音，来自 Wikimedia Commons 的 [Rain (1)](https://commons.wikimedia.org/wiki/File:Rain_(1).ogg) 和 [Trains through a railwa](https://commons.wikimedia.org/wiki/File:Trains_through_a_railwa.ogg)。录音经过节选、滤波、增益调整和 MP3 编码。其余环境声由浏览器合成。

可选天气数据由 [Open-Meteo](https://open-meteo.com/) 提供。数据和素材的使用条件分别以各来源为准。

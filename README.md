# Calculator

离线科学计算器，支持高精度实数计算、函数绘图、求根、统计和矩阵运算。下载源码后，直接打开 [www/index.html](www/index.html) 即可使用，无需安装依赖。

[简版介绍](README.short.md) · [在线体验](https://zyy0106.github.io/Calculator/) · [下载 Android APK](https://github.com/zyy0106/Calculator/releases/latest/download/Calculator-debug.apk) · [精度测试](docs/limits.md)

在线版来自 `main`，APK 来自最新的 GitHub Release。体验当前分支的全部功能，请使用本分支源码。

## 功能与操作

| 功能 | 使用方法 |
| --- | --- |
| 科学计算 | 输入分数、根式、幂、科学计数法、三角函数、双曲函数、指数和对数。可插入 π、e 和物理常数。 |
| 公式编辑 | 输入时实时排版，点击公式移动光标。语法提示可帮助定位空槽、括号和运算符错误。 |
| 变量与函数 | 保存 a、b、c、x、y、z，用 Ans 引用上次结果。编辑 f(x) 和 g(x) 后可代入、绘图或求根。 |
| 微积分与求根 | 点按 ∫ 输入定积分，长按选择导数。指定搜索区间可求函数的实根。 |
| 绘图 | 两条曲线可同时显示，支持缩放、平移和追踪。点击追踪旁的坐标按钮切换直角坐标与极坐标。 |
| 统计 | 输入数据和频数，查看均值、标准差等统计量。支持线性拟合和对 x、y 同取常用对数后的线性拟合。 |
| 矩阵 | 编辑 A、B、C、D，计算加减、乘法、正整数次幂、转置、逆矩阵、行列式和迹。 |

### 六列功能键

| 第一列 | 第二列 | 第三列 | 第四列 | 第五列 | 第六列 |
| --- | --- | --- | --- | --- | --- |
| x | f(x) | g(x) | ∫ | ← | → |
| 分数 | √ | x² | xʸ | ( | ) |
| sin | cos | tan | ln | π | e |

点按 **xʸ** 可直接输入任意指数。长按 **x²** 可选 x³，长按 **ln** 可选 lg 或自定义底数的对数。长按三角函数键可选反三角函数、双曲函数及反双曲函数。数字区保留五列。

### 两个示例

- **观察极限**　将 x 设为 `10^(-9)`，计算 `(2*(1+x)^(1/x)+e*(x-2))/x^2`，显示约 2.49175834。极限为 11e/12，但直接代入 0 会出现除零。
- **绘制玫瑰线**　将 f(x) 设为 `cos(3*x)`，切换到极坐标。此时 x 表示角度 θ，单位为弧度，范围从 0 到 2π，函数值表示半径 r。

### 计算精度

支持高精度的实数表达式使用 128 位十进制有效数字，结果栏显示最多 10 位有效数字。变量和 Ans 保留高精度结果。绘图、求根、数值积分和微分使用双精度。遇到不支持高精度的运算时，计算器会尝试用标准引擎求值。

[不定式测试集](output/limits.json) 包含 1,025 个算式，每式检查 7 个点。运行 `node tools/limits.test.js` 可复核全部 7,175 个点值。详见[测试方法和误差定义](docs/limits.md)。

## English

Calculator is an offline scientific calculator. Open [www/index.html](www/index.html) from a local checkout to use this branch. The live demo follows `main`, and the APK link points to the latest release.

- Enter fractions, powers, roots, logarithms, trigonometric and hyperbolic functions. Tap **xʸ** for a power or hold **x²** for a cube.
- Store six variables, reuse Ans, and define f(x) and g(x). Plot both functions in Cartesian or polar coordinates, trace points, find real roots, and evaluate definite integrals and derivatives.
- Compute descriptive statistics, fit linear or log-log models, and work with four matrices.
- Supported real expressions use 128 significant decimal digits internally and display up to 10. Plotting, root finding and numerical calculus use double precision.

## 本地构建 / Build

网页所需的 math.js、KaTeX 和字体已包含在 `www/`。如需本地服务器，可运行 `python -m http.server 8000 --directory www`。

Android 构建需要 Node.js 18+、JDK 17 和 Android SDK 34。安装依赖后，Windows 用户可运行 `.\build_apk.ps1`。其他平台可按以下步骤构建。

```sh
npm ci
npx cap sync android
cd android
./gradlew assembleDebug
```

APK 输出到 `android/app/build/outputs/apk/debug/app-debug.apk`。Windows 脚本还会将它复制到项目根目录的 `Calculator-debug.apk`。

## 贡献与许可 / Contributing and license

欢迎提交 Issue 和 Pull Request。请在 `www/index.html` 中修改界面与计算逻辑，并说明受影响的功能和验证方法。

[MIT License](LICENSE) · [第三方许可 / Third-party notices](THIRD_PARTY_NOTICES.md) · [zyy0106](https://github.com/zyy0106)

本项目供学习和个人使用，计算结果不提供保证。No warranty is provided for calculation results.

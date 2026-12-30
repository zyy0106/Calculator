# Calculator

离线科学计算器，支持高精度实数计算、函数绘图、求根、统计和矩阵运算。下载源码后，直接打开 [www/index.html](www/index.html) 即可使用，无需安装依赖。

[按键教程](#按键教程) · [简版介绍](README.short.md) · [在线体验](https://zyy0106.github.io/Calculator/) · [下载 Android APK](https://github.com/zyy0106/Calculator/releases/latest/download/Calculator-debug.apk) · [精度测试](docs/limits.md)

在线版来自 `main`，APK 来自最新的 GitHub Release。体验当前分支的全部功能，请使用本分支源码。

## 按键教程

**从分式积分开始**　计算 $\displaystyle\int_0^1\frac{x^2}{1+x^2}\,dx=1-\frac{\pi}{4}\approx0.2146018366$。

点 ∫ 后先填被积函数。输入分子后按 → 进入分母，填完分母后连按两次 →，第一次退出分数，第二次进入积分下限。填 0，按 →，填 1，最后按 =。

<p align="center"><img src="docs/tutorial/fraction.gif" width="340" alt="逐键输入分式积分，切换分子、分母和积分上下限，得到 0.2146018366"></p>

下面每段都从空白计算页开始。展开标题观看循环录屏，点击动图可查看原尺寸。指针按下时变蓝，选择长按菜单时要保持按住，滑到选项后再松开。

### 微积分与科学计算

<details>
<summary>指数与正弦的乘积积分 · 长按 e</summary>

计算 $\displaystyle\int_0^\pi e^{-x}\sin x\,dx=\frac{1+e^{-\pi}}{2}\approx0.5216069591$。长按 e 选择指数模板，输入 −x 后按 → 离开指数，再乘以 sin(x)。

<img src="docs/tutorial/exponential.gif" width="340" alt="长按 e 输入负指数，乘以正弦，设置积分上下限为 0 和 π">

</details>

<details>
<summary>复合函数求导 · 长按 ∫</summary>

长按 ∫ 选择 d/dx，输入 $\ln(1+x^2)$，按 → 填入求导点 1，得到导数 1。

<img src="docs/tutorial/derivative.gif" width="340" alt="输入对数复合函数并在 x 等于 1 处求导">

</details>

<details>
<summary>平方根、任意次幂与 n 次根</summary>

计算 $\sqrt9+2^3+\sqrt[2]{16}=15$。点 xʸ 输入任意指数。长按 √ 选 n 次根后，先填被开方数，再按 → 填根指数。

<img src="docs/tutorial/powers.gif" width="340" alt="用平方根、幂和自定义根指数求和">

</details>

<details>
<summary>立方与立方根 · 左右移动光标</summary>

计算 $2^3+\sqrt[3]{8}=10$。长按 x² 选立方，长按 √ 选立方根。用 ← 和 → 在根号内外移动。

<img src="docs/tutorial/cube.gif" width="340" alt="长按选择立方与立方根，并检查光标位置">

</details>

<details>
<summary>自然对数、常用对数与自定义底数</summary>

计算 $\ln e+\lg 100+\log_2 8=6$。长按 ln 可选择后两种对数。自定义底数时先输入真数 8，再按 → 输入底数 2。

<img src="docs/tutorial/logs.gif" width="340" alt="演示三种对数的输入顺序">

</details>

<details>
<summary>反正弦与反余弦</summary>

长按 sin 和 cos，分别选择反函数。$\arcsin(0.5)+\arccos(0.5)=\pi/2$，结果以弧度表示。

<img src="docs/tutorial/angles.gif" width="340" alt="计算反正弦与反余弦之和">

</details>

<details>
<summary>正切、反正切与双曲函数</summary>

先输入 $\tan(\arctan 1)$，再加上 $\sinh 0+\cosh 0-\cos 0$，结果为 1。嵌套函数要逐层补齐右括号。

<img src="docs/tutorial/trig.gif" width="340" alt="长按 tan、sin 和 cos 选择反正切、双曲正弦和双曲余弦">

</details>

<details>
<summary>双曲正切</summary>

长按 tan，滑到 tanh 并松开，计算 $\tanh(1)\approx0.761594156$。

<img src="docs/tutorial/tangent.gif" width="340" alt="在长按菜单中选择双曲正切">

</details>

<details>
<summary>反双曲函数</summary>

长按 sin、cos、tan，选择各自的反双曲函数。先用反双曲正弦还原 sinh(1)，再加上反双曲余弦在 1 处和反双曲正切在 0 处的值，结果为 1。

<img src="docs/tutorial/inverse.gif" width="340" alt="输入三种反双曲函数，检查计算结果">

</details>

### 记忆、变量与函数

<details>
<summary>科学计数法、Ans、AC 与 DEL</summary>

先算 $2.5\times10^{-2}$。按 AC 后调用 Ans，输入 ÷ 6，再用 DEL 将 6 改成 5，结果为 0.005。

<img src="docs/tutorial/memory.gif" width="340" alt="清屏后调用上次结果，删除错误数字并重新计算">

</details>

<details>
<summary>物理常数与变量存储</summary>

在变量页选 a，打开物理常数，点真空中光速。返回键盘按 = 保存，再在计算页用 a 除以 1000，得到 299792.458 千米每秒。

<img src="docs/tutorial/variables.gif" width="340" alt="将真空中光速存入 a 并换算单位">

</details>

<details>
<summary>多变量代入</summary>

分别保存 b = 2、c = 3、y = 5、z = 7，每次输入后都按 =。回到计算页求 $by+cz=31$。

<img src="docs/tutorial/substitution.gif" width="340" alt="保存四个变量并代入计算">

</details>

<details>
<summary>定义和调用 f(x)、g(x)</summary>

在函数页分别保存 $f(x)=x^2$ 和 $g(x)=x+1$，回到计算页求 $f(3)+g(3)=13$。

<img src="docs/tutorial/functions.gif" width="340" alt="编辑两个函数，再用函数键求值">

</details>

### 绘图、求根、统计与矩阵

<details>
<summary>极坐标绘图与追踪</summary>

保存 $f(x)=4\cos(3x)$，进入绘图页，点击追踪旁的坐标按钮。切换到极坐标后，x 表示角度，函数值表示半径。开启追踪并移动指针查看三叶玫瑰线上的点。

<img src="docs/tutorial/plot.gif" width="340" alt="从直角坐标切换到极坐标，追踪三叶玫瑰线">

</details>

<details>
<summary>在指定区间求实根</summary>

保存 $f(x)=x^2-4$。进入求根页，保留默认区间 [−10, 10]，执行求根，得到 −2 和 2。

<img src="docs/tutorial/roots.gif" width="340" alt="保存二次函数并求出两个实根">

</details>

<details>
<summary>数据录入、线性拟合、双对数拟合与统计量</summary>

逐行输入 (1, 2)、(2, 4)、(3, 6)，频数留空。先查看拟合直线 $y=2x$，再点取 Log₁₀，最后打开变量统计查看均值和标准差。

<img src="docs/tutorial/statistics.gif" width="340" alt="逐格输入三组数据，切换拟合方式并查看统计量">

</details>

<details>
<summary>定义矩阵并求行列式</summary>

将矩阵 A 的行数和列数都设为 2，第一行填 1、2，第二行填 3、4。回到矩阵计算，点行列式，输入 A 并补右括号，得到 $1\times4-2\times3=-2$。

<img src="docs/tutorial/matrix.gif" width="340" alt="定义二阶矩阵并计算其行列式">

</details>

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

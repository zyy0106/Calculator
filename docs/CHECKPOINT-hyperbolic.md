# 双曲函数、指数键与历史用例 PDF：检查点

使用当前会话串行完成，基线 `6589be0`。唯一页面 `www/index.html`，内核离线副本 `tools/editor-core.js`，Android 页面是派生资源；历史语料以该提交的 `tools/numeric-stress.js` 为唯一来源。禁止改动历史生成器、求根/积分算法、`.github/workflows/1.tex`，不构建/提交/发布 APK。

实际 W/p/L/U 未知；H=32,000、B=24,000、F=24,000 的保守情景不能用于派发。下表为预算脚本条件情景 W=100,000、p=80%、L未设，H/B/F=80k/60k/24k，u=1.25；不是会话容量实测。由于 U 未知，各阶段只读符号附近的小块并在完成时记录结果。工具返回目标每批 180–190 tokens，首次接口定位可合并返回并计入 R；失败最多三个代表。

| 阶段 | 读取锚点 → 允许写入 | R/G/V/Q | N / rho | 停止验收 |
|---|---|---|---|---|
| A | 页面 `LP_ITEMS/LP_SHORT`、内核 `FN_INPUT/FN_TEX/serNode/texNode` → 页面与内核 | 1800/1100/550/8000 | 38313 / .639 | 所有旧短按和反三角保留；新函数及指数有正确序列化、TeX、空槽校验、对称内联。 |
| B (A 后) | 浏览器测试 harness 与选择器 → 独立逐键浏览器脚本，必要的旧断言迁移 | 1900/2300/1000/8000 | 40500 / .675 | 真实可见按键、长按拖选、逐项数值比对；旧页面回归通过。 |
| C (独立) | Git 固定提交生成器及 PDF 检查工具 → 导出脚本、PDF | 1900/2100/900/4000 | 35125 / .585 | 10,000 唯一表达式及矩阵数据，编号/分页/可提取完整，目检各章节样页。 |

不得用调用 append、evaluate 或注入表达式替代新功能逐键验收。PDF 的历史数据不声称是历史逐键日志。每阶段未变片段最多读取两次；每项最多两个候选，连续两轮无新信息不再盲重试。

## 验收记录

- A：两个编辑器副本一致（30,225 字符内联块）；Web 页面与已追踪 Android Web 资产逐字节相同。不改数值内核，也未观察真机。
- B：`node tools/hyperbolic-buttons.test.js` 435/435（360×640 与 420×860 两种视口，3,762 次点击 / 582 次长按拖选，0 页面异常）；其中 12 项逐按键组合全部新增操作做积分和求导。`node tools/suite-v3.js` 119/119；`node tools/editor-core.js --selftest` 通过；`node tools/editor-core.test.js` 5706/5706；`node tools/syntax-fuzz.js` 3000/3000。旧测试的 `ln(e)` 现改为短按 e 按键；按键改为指针绑定后，旧 harness 的 ID 按键同样以浏览器指针事件触发。
- C：`6589be0` / `0xFADE45DE` 固定种子复原 10,000 条唯一项（四类各 2,500 条）与 18 个边界探针。PDF 2168 页，5 项可点目录，7 张代表页面目检；`pdftotext` 往返逐条比对所有表达式、矩阵输入、参考值和容差，10,018 项无缺失或截断。保留的是参考值，历史用例并非逐键日志。

复现 PDF（PowerShell 7，Python 需安装 ReportLab，`pdftotext` 在 PATH）：

```powershell
node tools/export-numeric-cases.js > "$env:TEMP/webcasio-historical-cases.json"
python tools/render-numeric-cases-pdf.py "$env:TEMP/webcasio-historical-cases.json" output/pdf/WebCASIO-v3.2.0-10000-cases.pdf
```

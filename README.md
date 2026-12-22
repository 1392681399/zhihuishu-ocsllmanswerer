# 智慧树 · OCSLLMAnswerer 连续答题

在智慧树逐题练习页面读取题目，通过本机 OCSLLMAnswerer 查询答案，选中并核对选项，尝试提交本题，再进入下一题喵。

**[安装油猴脚本](https://raw.githubusercontent.com/1392681399/zhihuishu-ocsllmanswerer/main/zhihuishu-ocs.user.js)** · [安装 Tampermonkey](https://www.tampermonkey.net/) · [获取本地服务](https://github.com/Zephyr-Lyu/OCSLLMAnswerer) · [反馈问题](https://github.com/1392681399/zhihuishu-ocsllmanswerer/issues)

> 仅在课程允许的自测或练习中使用，AI 可能答错喵。第一次请点 **仅选本题**，确认选项对应正确再开连续模式喵。连续模式默认会尝试提交单题，整卷交卷请自行检查和操作喵。

## 先选一条安装路线

- **已经在用 OCSLLMAnswerer** —— 启动服务，打开 [本机检测页](http://localhost:5000/)，看到 `code` 为 `1` 就直接跳到[安装浏览器扩展和脚本](#browser)喵。
- **第一次安装** —— 按下面的 Windows 教程从第 1 步开始，浏览器和服务放在同一台电脑上喵。

需要一台 Windows 10/11 电脑、Chrome 或 Edge、智慧树账号，以及能使用支持严格 JSON Schema 输出的模型的 API Key 喵。无需另外安装 OCS 网课助手，也不用导入题库配置喵。

## 1. 下载并启动本地服务

### 1.1 下载文件

1. 打开 [OCSLLMAnswerer 项目](https://github.com/Zephyr-Lyu/OCSLLMAnswerer)，点击绿色 **Code → Download ZIP** 喵。
2. 右键下载的压缩包，选 **全部解压**，打开解压后的文件夹，直到能看见 `main.py` 和 `.env.template` 喵。
3. 在文件夹上方的地址栏输入 `powershell` 并按回车，打开的窗口就已经位于正确目录喵。

### 1.2 安装运行环境

复制下面一行到 PowerShell，按回车执行，已装 uv 可跳过喵。

```powershell
winget install --id astral-sh.uv -e
```

如果提示找不到 winget，请按 [uv 官方安装指南](https://docs.astral.sh/uv/getting-started/installation/) 的 Windows 步骤安装喵。安装后关闭窗口，按 1.1 的第 3 步重新打开 PowerShell，依次执行以下命令喵。

```powershell
uv --version
uv sync --locked
if (!(Test-Path .env)) { Copy-Item .env.template .env }
notepad .env
```

首次同步会下载 Python 和依赖，需要等一会儿喵。若下载的后端没有 `uv.lock`，请改用该版本的安装说明喵。

### 1.3 填写模型配置

以 OpenRouter 为例，登录 [API Keys 页面](https://openrouter.ai/keys)，点击 **Create Key**，创建并复制密钥喵。在刚打开的记事本里修改对应的配置，下面是示例，已有配置可保留喵。

```ini
OPENAI_BASE_URL="https://openrouter.ai/api/v1"
OPENAI_API_KEY="在这里换成你自己的密钥"
OPENAI_MODEL="openai/gpt-4o-mini"
OPENAI_API_FORMAT="chat_completions"
OPENAI_TIMEOUT_SECONDS="50"
```

按 **Ctrl + S** 保存，关闭记事本喵。模型是否可用、是否收费取决于服务商和账号余额，请先核对喵。密钥只放在本机的 `.env`，不要写进油猴脚本、截图或 Issue 喵。

### 1.4 启动并检查

回到 PowerShell，执行下面一行喵。

```powershell
uv run --locked python main.py
```

**保留这个窗口**，再用浏览器打开 [http://localhost:5000/](http://localhost:5000/) 喵。看到类似下面的内容，说明本机服务已启动，模型能否正常回答要在第 3 步验证喵。

```json
{"code":1,"msg":"OCS ChatGPT Server is running"}
```

<a id="browser"></a>
## 2. 安装浏览器扩展和脚本

1. 用电脑打开 [Tampermonkey 官网](https://www.tampermonkey.net/)，选择当前浏览器，进入扩展商店并点 **添加扩展程序** 喵。
2. Chrome 地址栏输入 `chrome://extensions/`，Edge 输入 `edge://extensions/`，找到 Tampermonkey → **详细信息**，打开 **允许用户脚本** 喵。如果没有这个开关，按扩展提示开启扩展管理页的 **开发者模式** 喵。
3. 点击 **[安装智慧树脚本](https://raw.githubusercontent.com/1392681399/zhihuishu-ocsllmanswerer/main/zhihuishu-ocs.user.js)**，在 Tampermonkey 页面点击 **安装** 喵。
4. 如果只看到代码，按 **Ctrl + A**、**Ctrl + C**，点浏览器工具栏的 Tampermonkey → **添加新脚本**，全选替换默认内容，按 **Ctrl + S** 保存喵。也可以打开[仓库中的脚本](./zhihuishu-ocs.user.js)，用代码框右上角的复制按钮复制全文喵。
5. 打开 Tampermonkey 管理面板，确认脚本已启用，刷新智慧树页面喵。

## 3. 第一次练习

打开智慧树的文字选择题，切到一次只显示一道题的页面，在右侧找到 **智慧树 · 本地答题** 面板喵。

| 顺序 | 操作 | 检查结果 |
| --- | --- | --- |
| ① | 检测连接 | 首次按提示允许访问 localhost，应显示连接成功喵。 |
| ② | 预览本题 | 对照题干、题型和每个选项，顺序不一致就先停下喵。 |
| ③ | 仅选本题 | 会请求模型并点击选项，核对答案与解析，脚本不会主动提交或切题喵。 |
| ④ | 连续答题 | 从当前题重新请求，核对选中状态后尝试提交和切题，检测到新题后继续喵。 |
| ⑤ | 停止 | 中止后续操作，已经发出的提交无法撤销喵。 |

**关于提交**：勾选「点击本题提交 / 确定」时会尝试点击匹配的按钮喵。取消勾选或找不到提交按钮时仍会尝试点击下一题，适合自动保存的页面喵。点击不代表保存成功，请核对平台的已答标记，部分页面选中后就会自动保存喵。

**下次使用**只要在后端文件夹打开 PowerShell，运行 `uv run --locked python main.py`，再刷新答题页即可喵。结束时点「停止」，在 PowerShell 按 **Ctrl + C** 关闭服务喵。

## 常见问题

| 现象 | 处理方法 |
| --- | --- |
| 没有面板 | 确认域名以 `.zhihuishu.com` 结尾，检查扩展的网站访问权限、用户脚本开关并刷新喵。 |
| 检测连接失败 | 先打开本机检测页，打不开就看后端窗口是否报错，能打开就检查油猴对 localhost 的授权喵。 |
| 能连接但不能答题 | 查看后端报错，401 检查密钥，429 检查限流和额度，结构化输出报错请换支持严格 JSON Schema 的模型，改完配置重启服务喵。 |
| 预览识别失败 | 确认是逐题模式、文字选项且已加载完毕，暂不支持图片、填空、简答和整页多题喵。 |
| 点了提交却没切题 | 页面可能需要手动确认，或按钮文案未适配，约 12 秒未检测到新题会停止，请先核对保存状态再手动切题喵。 |
| 刷新后不继续 | 整页刷新或更换答题窗口后请重新点击「连续答题」喵。 |
| 重复题目或选中状态异常 | 脚本会停止，先关闭其他自动答题脚本，检查当前题后再继续喵。 |

## 数据和兼容性

脚本向本机 `POST /search` 发送题干、选项和题型，后端可能把这些内容转发给配置的模型服务商并记录到控制台喵。请只处理允许外发的内容，避免将后端 5000 端口开放到公网，上游若监听 `0.0.0.0`，建议仅本机使用时将监听地址改为 `127.0.0.1` 喵。

已用模拟页面和模拟接口验证单选、多选、判断、切题和停止操作，尚未在真实课程页面完成端到端验证喵。页面结构参考 [OCS 的智慧树适配](https://github.com/ocsjs/ocsjs/blob/5.0/packages/scripts/src/projects/zhs.ts)，后端由 [OCSLLMAnswerer](https://github.com/Zephyr-Lyu/OCSLLMAnswerer) 独立提供喵。反馈时请附浏览器版本、面板提示和脱敏后的按钮截图，遮住姓名、学号、课程内容和密钥喵。

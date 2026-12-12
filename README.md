# mom-web

## 识字课程编写规则

- **练写优先看用途，再看难度。** 从写日期、记菜钱、留便条、填姓名等真实手写场景选字。经常用到、笔画少或结构容易掌握的字优先练写。例如“千”只有三笔，称重和记数量都能用到。第一阶段将“一至十、百、千、万、大、小、多、少”列为基础练写字。
- **认读也是独立目标。** “码、验、链、频”等多见于手机提示，先能认出并知道该怎么操作就有用。“零”常见，但初学时笔画较多，先用“零钱”练认读。逐字设置 `needWrite`，练写占比用于观察学习负担。
- **先选生活词，再造生活句。** 每个字配两个含目标字的常用词或口语搭配。用其中至少一个完整搭配写一句 6～14 个汉字的话，优先选家人会说、能想象出场景的句子。例如“千克、一千”配“我买了两千克大米。”同音字要给听者线索，例如“姐姐请我去她家吃晚饭。”
- **界面、阅读和手写各用一套字形。** 提示、导航、操作按钮用系统黑体。学习卡、题目选项、例句和错题中的学习文字用宋体，包括可以点读的文字。描红和笔顺示范沿用 Hanzi Writer 笔画。
- 修改词库时保留学习项 ID，运行 `node scripts/validateCurriculum.mjs` 检查数量字、字词句、干扰项和出题，再运行 `npm.cmd run build`。

This template should help get you started developing with Vue 3 in Vite.

## 安卓朗读与 Netlify 发布

安卓从站点的 `audio/` 目录按需播放普通话 MP3。增改朗读文本时，请补上 `public/audio/` 中的音频和 `src/data/recordings.json` 中对应的文本映射，然后运行词库校验。部署时发布整个 `dist` 目录，其中包含网页、字体和声音。

## Recommended IDE Setup

[VS Code](https://code.visualstudio.com/) + [Vue (Official)](https://marketplace.visualstudio.com/items?itemName=Vue.volar) (and disable Vetur).

## Recommended Browser Setup

- Chromium-based browsers (Chrome, Edge, Brave, etc.):
  - [Vue.js devtools](https://chromewebstore.google.com/detail/vuejs-devtools/nhdogjmejiglipccpnnnanhbledajbpd)
  - [Turn on Custom Object Formatter in Chrome DevTools](http://bit.ly/object-formatters)
- Firefox:
  - [Vue.js devtools](https://addons.mozilla.org/en-US/firefox/addon/vue-js-devtools/)
  - [Turn on Custom Object Formatter in Firefox DevTools](https://fxdx.dev/firefox-devtools-custom-object-formatters/)

## Customize configuration

See [Vite Configuration Reference](https://vite.dev/config/).

## Project Setup

```sh
npm install
```

### Compile and Hot-Reload for Development

```sh
npm run dev
```

### Compile and Minify for Production

```sh
npm run build
```

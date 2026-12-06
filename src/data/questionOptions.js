import { allItems } from './curriculum.js'
import { shuffled } from '../composables/useLearningEngine.js'

// 同一个字可以出现在多组里，兼顾单独朗读和放在词里时的不同读音。
const groups = [
  '叔输书 姐解 儿而 伴半 件贱见 孩还 处触 夕西析息 家佳加 室是视示势似 客刻 个各 他她',
  '地的 名明 字自 姓幸兴 一衣 十实时 工功公攻 五午 田填 穴学 七期 丸玩完 百柏',
  '力立 零铃 雨语宇 太态 天添 尖间 步布不部 元园圆员 份奋 块快 决绝觉 手守首 线现',
  '卖迈 贵柜桂 宝保 划化话画 付复 代袋待戴带 支枝知汁 茶查察 月悦 目幕慕暮木 生升声 晴情 晨陈',
  '棋其 今金斤 令另 作坐座做 中钟终 申身伸 占站 店电 观关 在载 有友 羊阳洋 平屏评苹',
  '到道倒 指止纸 井警 量亮 先鲜 流留 音因阴 章张 暗按 网往 路录 定订 受授',
  '消销 清轻 计记继技纪 讲奖 拒距句 挡党 艳验 返反 近进 戊悟 咸闲 抱报 册测',
  '余愉 庄装 吉级急 古股 边编 闭必 下夏 裁才财 新薪心辛 位未 正证郑 阶接街 长掌',
  '住注柱祝助 言沿颜 任认 险显 码马 密蜜秘 连莲联 骗片 篇偏 轮伦 账帐 浆将江姜 冻动',
  '东冬 结洁 全泉 合核和河何 惊京睛 讯迅 素诉 备倍贝 召照 树数 叶页 叫教 提题',
  '林邻 慢漫 响想享 向项 晌赏 至置智 饭贩 相箱香 维唯围 失湿 得德 值植直 昭招',
  '度渡 帮邦 以已',
  '他她它 在再 做作坐座 带戴 买卖 便片 行航 觉角 觉嚼 量梁 更耕 数属 数树 相象向 得的地了 发法 还环 藏脏 待呆 重种 单丹',
].join(' ').split(' ')

const confusable = new Map()
for (const group of groups) {
  for (const char of group) {
    if (!confusable.has(char)) confusable.set(char, new Set())
    for (const other of group) confusable.get(char).add(other)
  }
}

export function suitableDistractor(item, candidate) {
  return candidate !== item.char && !item.sentence.includes(candidate) &&
    !confusable.get(item.char)?.has(candidate)
}

export function makeOptions(item, count) {
  const others = new Set(item.distractors.filter(char => suitableDistractor(item, char)))
  if (others.size < count - 1) {
    for (const entry of shuffled(allItems)) {
      if (suitableDistractor(item, entry.char)) others.add(entry.char)
      if (others.size >= count - 1) break
    }
  }
  return shuffled([item.char, ...[...others].slice(0, count - 1)])
}

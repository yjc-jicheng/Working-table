/* Shared pet-care rules for the browser and the authenticated API. */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.LabPet = api;
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';

  const foods = Object.freeze({
    fish: Object.freeze({ name: '小鱼干', emoji: '🐟', price: 3, hunger: 26, happiness: 7, energy: 0 }),
    carrot: Object.freeze({ name: '脆脆胡萝卜', emoji: '🥕', price: 3, hunger: 18, happiness: 12, energy: 0 }),
    jelly: Object.freeze({ name: '星星果冻', emoji: '🍮', price: 5, hunger: 18, happiness: 11, energy: 12 })
  });
  const initial = Object.freeze({
    hunger: 78, happiness: 76, energy: 82, cleanliness: 88, coins: 18,
    inventory: Object.freeze({ fish: 2, carrot: 1, jelly: 1 }),
    lastDailyReward: '', updatedAt: ''
  });
  const characters = Object.freeze({
    otter: Object.freeze({ name: '水獭', emoji: '🦦', group: '动物伙伴', lines: ['先喝口水，再继续努力。', '今天也在认真漂流。', '你写代码，我帮你看着泡泡。'] }),
    capybara: Object.freeze({ name: '水豚', emoji: '🐹', group: '动物伙伴', lines: ['稳住，事情会慢慢变好。', '休息一下也算科研计划。', '今日份平静已送达。'] }),
    axolotl: Object.freeze({ name: '六角恐龙', emoji: '🫧', group: '动物伙伴', lines: ['愿灵感像气泡一样冒出来。', '实验不顺时，先游一圈。', '新的一天，新的再生能力。'] }),
    tardigrade: Object.freeze({ name: '缓步动物', emoji: '🧬', group: '动物伙伴', lines: ['慢一点，也能走得很远。', '抗压小能手正在陪伴你。', '今天的微小进展也值得记下。'] }),
    pufferfish: Object.freeze({ name: '河豚', emoji: '🐡', group: '动物伙伴', lines: ['灵感来啦，鼓起勇气试试看。', '遇到难题，先把自己放松。', '我在旁边鼓鼓气。'] }),
    labmouse: Object.freeze({ name: '实验室小鼠', emoji: '🐁', group: '动物伙伴', lines: ['数据会记得你的耐心。', '小步迭代，也是在前进。', '今天要不要检查一下对照组？'] }),
    cat: Object.freeze({ name: '奶盖猫', emoji: '🐈', group: '动物伙伴', lines: ['喵，键盘旁边的位置归我啦。', '伸个懒腰，再陪你写一会儿。', '今天也要记得奖励自己。'] }),
    shiba: Object.freeze({ name: '柴柴', emoji: '🐕', group: '动物伙伴', lines: ['汪！我来给你加油了。', '出门走两步，脑洞也会动起来。', '你专心工作，我负责开心。'] }),
    fox: Object.freeze({ name: '赤狐', emoji: '🦊', group: '动物伙伴', lines: ['我闻到灵感的味道了。', '遇到难题就换条路试试。', '小小进展也值得摇尾巴。'] }),
    redpanda: Object.freeze({ name: '小熊猫', emoji: '🦝', group: '动物伙伴', lines: ['树梢上的风也在替你加油。', '先喝水，再继续探索。', '今天的努力我都看见啦。'] }),
    penguin: Object.freeze({ name: '企鹅', emoji: '🐧', group: '动物伙伴', lines: ['滑一步也算向前一步。', '给你送来一块南极冰，冷静思考！', '我会一直摇摇摆摆陪着你。'] }),
    rabbit: Object.freeze({ name: '月兔', emoji: '🐇', group: '动物伙伴', lines: ['蹦蹦跳跳，烦恼都甩掉。', '胡萝卜补充完毕，继续加油。', '今晚月亮会记得你的努力。'] }),
    raccoon: Object.freeze({ name: '浣熊', emoji: '🦝', group: '动物伙伴', lines: ['我把好心情藏在口袋里啦。', '整理一下桌面，也整理一下思路。', '嘿，我发现了一个新点子！'] }),
    deer: Object.freeze({ name: '森林小鹿', emoji: '🦌', group: '动物伙伴', lines: ['森林里传来好消息：你在进步。', '慢慢走，也能走到很远的地方。', '我把一颗小星星送给你。'] }),
    owl: Object.freeze({ name: '猫头鹰', emoji: '🦉', group: '动物伙伴', lines: ['咕咕，深夜也要记得休息。', '我来陪你看一会儿数据。', '每个好问题都值得耐心等待。'] }),
    frog: Object.freeze({ name: '青蛙博士', emoji: '🐸', group: '动物伙伴', lines: ['呱！今天的假设也很有趣。', '池塘边散步能想到新办法。', '跳过小水坑，继续向前！'] }),
    hoshino: Object.freeze({ name: '星野研究员', emoji: '🧑🏻‍🔬', group: '原创角色', lines: ['实验记录写好了吗？我来一起检查。', '今天也离答案更近了一点。', '先休息五分钟，回来继续突破。'] }),
    tsukimi: Object.freeze({ name: '月见航海士', emoji: '👩🏻‍🚀', group: '原创角色', lines: ['下一站是灵感星球，准备出发！', '新的发现正在宇宙里等着我们。', '把难题拆成小星星，一颗颗点亮。'] }),
    sakura: Object.freeze({ name: '樱庭魔法师', emoji: '🧙🏻‍♀️', group: '原创角色', lines: ['用一点耐心，施展今天的魔法。', '你的坚持正在悄悄发光。', '要不要用灵感药水休息一下？'] }),
    yuki: Object.freeze({ name: '雪音剑士', emoji: '🧝🏻‍♀️', group: '原创角色', lines: ['今天也来守护你的专注力。', '每次尝试都是经验值。', '拔剑吧，下一步实验要开始啦！'] }),
    sora: Object.freeze({ name: '空音乐家', emoji: '🧑🏻‍🎤', group: '原创角色', lines: ['给今天的进展配一段小小旋律。', '卡住的时候，换个节奏试试看。', '完成一件小事，也值得庆祝。'] }),
    haru: Object.freeze({ name: '晴人学长', emoji: '👨🏻‍🎓', group: '原创角色', lines: ['别着急，方法总会找到的。', '我把今天的好运分你一半。', '做得不错，去喝口水再回来吧。'] })
  });

  function clamp(value, min, max) { return Math.max(min, Math.min(max, value)); }
  function state(value, now) {
    const src = value && typeof value === 'object' ? value : {};
    const inventory = src.inventory && typeof src.inventory === 'object' ? src.inventory : {};
    const result = {
      hunger: clamp(Number.isFinite(Number(src.hunger)) ? Math.round(Number(src.hunger)) : initial.hunger, 0, 100),
      happiness: clamp(Number.isFinite(Number(src.happiness)) ? Math.round(Number(src.happiness)) : initial.happiness, 0, 100),
      energy: clamp(Number.isFinite(Number(src.energy)) ? Math.round(Number(src.energy)) : initial.energy, 0, 100),
      cleanliness: clamp(Number.isFinite(Number(src.cleanliness)) ? Math.round(Number(src.cleanliness)) : initial.cleanliness, 0, 100),
      coins: clamp(Number.isFinite(Number(src.coins)) ? Math.floor(Number(src.coins)) : initial.coins, 0, 100000),
      inventory: {},
      lastDailyReward: typeof src.lastDailyReward === 'string' ? src.lastDailyReward.slice(0, 10) : '',
      updatedAt: typeof src.updatedAt === 'string' && Number.isFinite(Date.parse(src.updatedAt)) ? src.updatedAt : new Date(now).toISOString()
    };
    Object.keys(foods).forEach(function (id) {
      const count = Number(inventory[id]);
      result.inventory[id] = clamp(Number.isFinite(count) ? Math.floor(count) : initial.inventory[id], 0, 99);
    });
    return result;
  }
  function advance(value, now) {
    const stamp = Number.isFinite(now) ? now : Date.now();
    const current = state(value, stamp);
    const elapsed = Math.max(0, stamp - Date.parse(current.updatedAt));
    current.hunger = clamp(current.hunger - Math.floor(elapsed / (4 * 60 * 60 * 1000)), 0, 100);
    current.happiness = clamp(current.happiness - Math.floor(elapsed / (6 * 60 * 60 * 1000)), 0, 100);
    current.energy = clamp(current.energy - Math.floor(elapsed / (8 * 60 * 60 * 1000)), 0, 100);
    current.cleanliness = clamp(current.cleanliness - Math.floor(elapsed / (12 * 60 * 60 * 1000)), 0, 100);
    current.updatedAt = new Date(stamp).toISOString();
    return current;
  }
  function problem(message, code, status) {
    const error = new Error(message);
    error.code = code;
    error.status = status || 400;
    return error;
  }
  function apply(value, action, foodId, now) {
    const stamp = Number.isFinite(now) ? now : Date.now();
    const current = advance(value, stamp);
    const add = function (key, amount) { current[key] = clamp(current[key] + amount, 0, 100); };
    if (action === 'feed') {
      const food = foods[foodId];
      if (!food) throw problem('请选择有效的食物', 'invalid_food');
      if (current.inventory[foodId] < 1) throw problem('这类食物已经吃完了，可以去小卖部补货', 'food_empty', 409);
      current.inventory[foodId]--;
      add('hunger', food.hunger); add('happiness', food.happiness); add('energy', food.energy);
    } else if (action === 'play') {
      if (current.energy < 12) throw problem('小伙伴有点累了，让它先休息一会儿', 'pet_tired', 409);
      add('happiness', 20); add('hunger', -6); add('energy', -12); add('cleanliness', -2);
      current.coins = clamp(current.coins + 1, 0, 100000);
    } else if (action === 'clean') {
      add('cleanliness', 35); add('happiness', 6); add('energy', -3);
    } else if (action === 'sleep') {
      add('energy', 30); add('happiness', 2); add('hunger', -4);
    } else if (action === 'pet') {
      add('happiness', 6);
    } else if (action === 'daily') {
      const day = new Date(stamp).toISOString().slice(0, 10);
      if (current.lastDailyReward === day) throw problem('今天已经领过陪伴奖励了，明天再来看看吧', 'daily_already_claimed', 409);
      current.lastDailyReward = day;
      current.coins = clamp(current.coins + 10, 0, 100000);
      current.inventory.fish = clamp(current.inventory.fish + 1, 0, 99);
    } else if (action === 'buy') {
      const food = foods[foodId];
      if (!food) throw problem('请选择有效的商品', 'invalid_food');
      if (current.inventory[foodId] >= 99) throw problem('食物袋已经装满了', 'inventory_full', 409);
      if (current.coins < food.price) throw problem('金币不够，摸摸或陪小伙伴玩一会儿再来吧', 'not_enough_coins', 409);
      current.coins -= food.price;
      current.inventory[foodId]++;
    } else {
      throw problem('不支持这个互动动作', 'invalid_pet_action');
    }
    current.updatedAt = new Date(stamp).toISOString();
    return current;
  }
  function mood(value) {
    const current = state(value, Date.now());
    if (current.hunger <= 20) return { label: '肚子咕咕叫', emoji: '🥺' };
    if (current.energy <= 20) return { label: '有点困了', emoji: '😴' };
    if (current.cleanliness <= 20) return { label: '想洗个澡', emoji: '🫧' };
    if (current.happiness <= 25) return { label: '想和你玩', emoji: '💭' };
    if (current.happiness >= 85 && current.energy >= 70) return { label: '精神抖擞', emoji: '✨' };
    return { label: '陪你工作', emoji: '💛' };
  }

  return { foods: foods, initial: initial, characters: characters, state: state, advance: advance, apply: apply, mood: mood };
});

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

  return { foods: foods, initial: initial, state: state, advance: advance, apply: apply, mood: mood };
});

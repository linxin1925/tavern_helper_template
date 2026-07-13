import { defineMvuDataStore } from '@util/mvu';
import { Schema } from '../../schema';

// 绑定"当前楼层"：每一楼的状态栏 iframe 挂载在该楼消息里，应显示该楼自己的 stat_data。
// 原写死 message_id: 0 是错的——状态栏永远显示 msg0 初始值 500/0/0/100，
// 无法反映 AI 每轮在当前楼层应用的 <UpdateVariable> patch。
// 参考 界面/角色创建/App.vue 用的同样是 getCurrentMessageId()。
export const useDataStore = defineMvuDataStore(Schema, {
  type: 'message',
  message_id: getCurrentMessageId(),
});

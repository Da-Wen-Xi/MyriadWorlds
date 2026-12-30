// 《昆仑道友》云函数 login：返回当前微信用户的 openid，用作云端存档文档 _id
const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = async function () {
  const wxContext = cloud.getWXContext();
  const db = cloud.database();
  // 幂等创建存档集合，避免漏建 player_save 导致客户端读写出错
  try {
    await db.createCollection('player_save');
  } catch (e) {
    // -502005 / ALREADY_EXISTS：集合已存在，忽略
  }
  return {
    openid: wxContext.OPENID,
    appid: wxContext.APPID
  };
};

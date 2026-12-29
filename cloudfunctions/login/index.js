// 《万界长生》云函数 login：返回当前微信用户的 openid，用作云端存档文档 _id
const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = async function () {
  const wxContext = cloud.getWXContext();
  return {
    openid: wxContext.OPENID,
    appid: wxContext.APPID
  };
};

var IsWeChat = function ()
{
    var wxRuntime = (typeof window !== 'undefined') ? window.wx : null;

    return !!(wxRuntime && typeof wxRuntime.createCanvas === 'function');
};

module.exports = IsWeChat;

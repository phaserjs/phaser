/* global globalThis, GameGlobal */

/**
 * @author       Richard Davey <rich@phaser.io>
 * @copyright    2013-2026 Phaser Studio Inc.
 * @license      {@link https://opensource.org/licenses/MIT|MIT License}
 */

var installed = false;

var Install = function ()
{
    if (installed)
    {
        return;
    }

    var root = (typeof globalThis !== 'undefined') ? globalThis : (typeof GameGlobal !== 'undefined' ? GameGlobal : global);
    var wx = root.wx;

    if (!wx || typeof wx.createCanvas !== 'function')
    {
        throw new Error('Phaser WeChat adapter must run in a WeChat Mini Game environment.');
    }

    var systemInfo = (wx.getWindowInfo) ? wx.getWindowInfo() : wx.getSystemInfoSync();
    var listeners = {};
    var touchListeners = {};
    var mainCanvas = null;
    var document = {
        readyState: 'complete',
        hidden: false,
        body: null,
        documentElement: {
            clientLeft: 0,
            clientTop: 0
        }
    };

    var addListener = function (target, type, listener)
    {
        var targetListeners = target._phaserListeners;

        if (!targetListeners)
        {
            targetListeners = target._phaserListeners = {};
        }

        if (!targetListeners[type])
        {
            targetListeners[type] = [];
        }

        if (targetListeners[type].indexOf(listener) === -1)
        {
            targetListeners[type].push(listener);
        }
    };

    var removeListener = function (target, type, listener)
    {
        var targetListeners = target._phaserListeners;

        if (!targetListeners || !targetListeners[type])
        {
            return;
        }

        var index = targetListeners[type].indexOf(listener);

        if (index !== -1)
        {
            targetListeners[type].splice(index, 1);
        }
    };

    var dispatch = function (target, type, event)
    {
        var targetListeners = target._phaserListeners;

        if (targetListeners && targetListeners[type])
        {
            targetListeners[type].slice().forEach(function (listener)
            {
                listener.call(target, event);
            });
        }
    };

    var makeTarget = function (target)
    {
        target.addEventListener = function (type, listener)
        {
            addListener(target, type, listener);
        };
        target.removeEventListener = function (type, listener)
        {
            removeListener(target, type, listener);
        };

        return target;
    };

    var getTouch = function (touch)
    {
        var copy = {};

        for (var key in touch)
        {
            copy[key] = touch[key];
        }

        copy.identifier = (touch.identifier !== undefined) ? touch.identifier : touch.id;
        copy.clientX = (touch.clientX !== undefined) ? touch.clientX : touch.x;
        copy.clientY = (touch.clientY !== undefined) ? touch.clientY : touch.y;
        copy.pageX = (touch.pageX !== undefined) ? touch.pageX : copy.clientX;
        copy.pageY = (touch.pageY !== undefined) ? touch.pageY : copy.clientY;

        return copy;
    };

    var dispatchTouch = function (type, event)
    {
        if (!mainCanvas)
        {
            return;
        }

        var touches = (event.touches || []).map(getTouch);
        var changedTouches = (event.changedTouches || []).map(getTouch);
        var normalized = {
            type: type,
            target: mainCanvas,
            touches: touches,
            targetTouches: touches,
            changedTouches: changedTouches,
            cancelable: false,
            defaultPrevented: false,
            preventDefault: function () {}
        };

        dispatch(mainCanvas, type, normalized);
    };

    var onTouchStart = function (event) { dispatchTouch('touchstart', event); };
    var onTouchMove = function (event) { dispatchTouch('touchmove', event); };
    var onTouchEnd = function (event) { dispatchTouch('touchend', event); };
    var onTouchCancel = function (event) { dispatchTouch('touchcancel', event); };
    var wxTouchHandlers = {
        touchstart: [ 'onTouchStart', 'offTouchStart', onTouchStart ],
        touchmove: [ 'onTouchMove', 'offTouchMove', onTouchMove ],
        touchend: [ 'onTouchEnd', 'offTouchEnd', onTouchEnd ],
        touchcancel: [ 'onTouchCancel', 'offTouchCancel', onTouchCancel ]
    };

    var canvasElement = function (type, width, height)
    {
        if (wx.createOffscreenCanvas)
        {
            return wx.createOffscreenCanvas({
                type: type || '2d',
                width: width || 1,
                height: height || 1
            });
        }

        throw new Error('Phaser WeChat adapter requires wx.createOffscreenCanvas for internal canvases.');
    };

    var createMainCanvas = function (canvas)
    {
        if (!mainCanvas)
        {
            mainCanvas = canvas || wx.createCanvas();
            mainCanvas._phaserWeChatCanvas = true;
            mainCanvas.style = mainCanvas.style || {};
            mainCanvas.addEventListener = function (type, listener)
            {
                addListener(mainCanvas, type, listener);

                if (listeners[type])
                {
                    listeners[type].ensure();
                }
            };
            mainCanvas.removeEventListener = function (type, listener)
            {
                removeListener(mainCanvas, type, listener);

                if (listeners[type])
                {
                    listeners[type].remove();
                }
            };
            mainCanvas.getBoundingClientRect = function ()
            {
                return {
                    left: 0,
                    top: 0,
                    width: mainCanvas.width,
                    height: mainCanvas.height
                };
            };
        }

        return mainCanvas;
    };

    var createElement = function (name)
    {
        if (name === 'canvas')
        {
            return canvasElement('2d');
        }

        var element = makeTarget({
            nodeType: 1,
            tagName: String(name).toUpperCase(),
            style: {},
            children: [],
            appendChild: function (child)
            {
                this.children.push(child);
                child.parentElement = this;
                child.parentNode = this;

                return child;
            },
            removeChild: function (child)
            {
                var index = this.children.indexOf(child);

                if (index !== -1)
                {
                    this.children.splice(index, 1);
                }

                child.parentElement = null;
                child.parentNode = null;

                return child;
            },
            setAttribute: function (key, value)
            {
                this[key] = value;
            },
            getBoundingClientRect: function ()
            {
                return {
                    left: 0,
                    top: 0,
                    width: this.clientWidth || systemInfo.windowWidth || 0,
                    height: this.clientHeight || systemInfo.windowHeight || 0
                };
            }
        });

        if (name === 'audio' || name === 'video')
        {
            element.canPlayType = function () { return ''; };
            element.play = function () {};
            element.pause = function () {};
        }

        if (name === 'a')
        {
            element.href = '';
        }

        return element;
    };

    var XMLHttpRequestAdapter = function ()
    {
        this.readyState = 0;
        this.status = 0;
        this.statusText = '';
        this.response = null;
        this.responseText = '';
        this.responseType = '';
        this.timeout = 0;
        this.withCredentials = false;
        this._headers = {};
        this._task = null;
        this._aborted = false;
    };

    XMLHttpRequestAdapter.prototype.open = function (method, url, async)
    {
        if (async === false)
        {
            throw new Error('Synchronous XMLHttpRequest is not supported in WeChat Mini Games.');
        }

        this.method = method;
        this.url = url;
        this.readyState = 1;
    };

    XMLHttpRequestAdapter.prototype.setRequestHeader = function (key, value)
    {
        this._headers[key] = value;
    };

    XMLHttpRequestAdapter.prototype.overrideMimeType = function () {};

    XMLHttpRequestAdapter.prototype.send = function (data)
    {
        var _this = this;
        var options = {
            url: this.url,
            method: this.method,
            data: data,
            header: this._headers,
            timeout: this.timeout,
            responseType: (this.responseType === 'arraybuffer') ? 'arraybuffer' : 'text',
            success: function (result)
            {
                if (_this._aborted) { return; }

                _this.readyState = 4;
                _this.status = result.statusCode;
                _this.statusText = String(result.statusCode);
                _this.response = result.data;
                _this.responseText = (typeof result.data === 'string') ? result.data : '';

                if (_this.onload) { _this.onload(); }
                if (_this.onloadend) { _this.onloadend(); }
            },
            fail: function (error)
            {
                if (_this._aborted) { return; }

                _this.readyState = 4;
                _this.status = 0;

                if (_this.onerror) { _this.onerror(error); }
                if (_this.onloadend) { _this.onloadend(); }
            }
        };

        this._task = wx.request(options);

        if (this._task && this._task.onProgressUpdate)
        {
            this._task.onProgressUpdate(function (progress)
            {
                if (_this.onprogress)
                {
                    _this.onprogress({
                        lengthComputable: progress.totalBytesExpectedToWrite > 0,
                        loaded: progress.totalBytesWritten,
                        total: progress.totalBytesExpectedToWrite
                    });
                }
            });
        }
    };

    XMLHttpRequestAdapter.prototype.abort = function ()
    {
        if (this._aborted) { return; }

        this._aborted = true;

        if (this._task && this._task.abort)
        {
            this._task.abort();
        }

        if (this.onabort) { this.onabort(); }
        if (this.onloadend) { this.onloadend(); }
    };

    document.body = createElement('body');
    document.body.clientWidth = systemInfo.windowWidth || 0;
    document.body.clientHeight = systemInfo.windowHeight || 0;
    document.addEventListener = function (type, listener)
    {
        addListener(document, type, listener);
    };
    document.removeEventListener = function (type, listener)
    {
        removeListener(document, type, listener);
    };
    document.getElementById = function () { return null; };
    document.elementFromPoint = function () { return mainCanvas; };
    document.createElement = createElement;

    root.window = root;
    root.document = document;
    root.navigator = root.navigator || {};
    root.navigator.userAgent = root.navigator.userAgent || ('WeChat MiniGame ' + (systemInfo.system || ''));
    root.navigator.appVersion = root.navigator.appVersion || root.navigator.userAgent;
    root.navigator.maxTouchPoints = root.navigator.maxTouchPoints || 10;
    root.navigator.getGamepads = root.navigator.getGamepads || function () { return []; };
    root.localStorage = root.localStorage || {
        getItem: function (key)
        {
            var value = wx.getStorageSync(key);
            return (value === undefined || value === '') ? null : value;
        },
        setItem: function (key, value)
        {
            wx.setStorageSync(key, String(value));
        },
        removeItem: function (key)
        {
            wx.removeStorageSync(key);
        }
    };
    root.devicePixelRatio = systemInfo.pixelRatio || 1;
    root.innerWidth = systemInfo.windowWidth || systemInfo.screenWidth || 0;
    root.innerHeight = systemInfo.windowHeight || systemInfo.screenHeight || 0;
    root.screen = root.screen || {
        width: systemInfo.screenWidth || root.innerWidth,
        height: systemInfo.screenHeight || root.innerHeight
    };
    root.performance = root.performance || {
        now: function () { return Date.now(); }
    };
    root.requestAnimationFrame = root.requestAnimationFrame || function (callback)
    {
        return setTimeout(function () { callback(root.performance.now()); }, 16);
    };
    root.cancelAnimationFrame = root.cancelAnimationFrame || clearTimeout;
    root.top = root;
    root.getComputedStyle = root.getComputedStyle || function (element) { return element.style || {}; };
    root.addEventListener = function (type, listener)
    {
        addListener(root, type, listener);
    };
    root.removeEventListener = function (type, listener)
    {
        removeListener(root, type, listener);
    };
    root.XMLHttpRequest = root.XMLHttpRequest || XMLHttpRequestAdapter;

    if (!root.atob)
    {
        root.atob = function (input)
        {
            var alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=';
            var output = '';
            var index = 0;

            input = String(input).replace(/[^A-Za-z0-9+/=]/g, '');

            while (index < input.length)
            {
                var enc1 = alphabet.indexOf(input.charAt(index++));
                var enc2 = alphabet.indexOf(input.charAt(index++));
                var enc3 = alphabet.indexOf(input.charAt(index++));
                var enc4 = alphabet.indexOf(input.charAt(index++));
                var chr1 = (enc1 << 2) | (enc2 >> 4);
                var chr2 = ((enc2 & 15) << 4) | (enc3 >> 2);
                var chr3 = ((enc3 & 3) << 6) | enc4;

                output += String.fromCharCode(chr1);

                if (enc3 !== 64) { output += String.fromCharCode(chr2); }
                if (enc4 !== 64) { output += String.fromCharCode(chr3); }
            }

            return output;
        };
    }

    if (typeof wx.onWindowResize === 'function')
    {
        wx.onWindowResize(function (result)
        {
            root.innerWidth = result.size.windowWidth;
            root.innerHeight = result.size.windowHeight;
            document.body.clientWidth = root.innerWidth;
            document.body.clientHeight = root.innerHeight;
            dispatch(root, 'resize', result);
        });
    }

    if (wx.createImage)
    {
        root.Image = function ()
        {
            var image = wx.createImage();

            image._phaserWeChatImage = true;

            return image;
        };
    }

    if (!root.AudioContext && wx.createWebAudioContext)
    {
        root.AudioContext = function ()
        {
            return wx.createWebAudioContext();
        };
    }

    if (!root.CanvasRenderingContext2D)
    {
        root.CanvasRenderingContext2D = function () {};
    }

    if (!root.WebGLRenderingContext)
    {
        root.WebGLRenderingContext = function () {};
    }

    root.HTMLCanvasElement = root.HTMLCanvasElement || function () {};
    root.HTMLImageElement = root.HTMLImageElement || function () {};

    if (typeof Symbol !== 'undefined' && Symbol.hasInstance)
    {
        Object.defineProperty(root.HTMLCanvasElement, Symbol.hasInstance, {
            configurable: true,
            value: function (canvas)
            {
                return !!(canvas && canvas._phaserWeChatCanvas);
            }
        });
        Object.defineProperty(root.HTMLImageElement, Symbol.hasInstance, {
            configurable: true,
            value: function (image)
            {
                return !!(image && image._phaserWeChatImage);
            }
        });
    }

    root.wx = wx;
    root.__phaserWeChatCreateCanvas = createMainCanvas;

    Object.keys(wxTouchHandlers).forEach(function (type)
    {
        var handlers = wxTouchHandlers[type];
        var add = handlers[0];
        var remove = handlers[1];
        var callback = handlers[2];

        var ensureTouchListener = function ()
        {
            if (!touchListeners[type] && typeof wx[add] === 'function')
            {
                wx[add](callback);
                touchListeners[type] = true;
            }
        };

        var removeTouchListener = function ()
        {
            var targetListeners = mainCanvas && mainCanvas._phaserListeners;

            if (targetListeners && targetListeners[type] && targetListeners[type].length === 0 && touchListeners[type])
            {
                if (typeof wx[remove] === 'function')
                {
                    wx[remove](callback);
                }

                touchListeners[type] = false;
            }
        };

        listeners[type] = {
            ensure: ensureTouchListener,
            remove: removeTouchListener
        };
    });

    installed = true;

    return {
        wx: wx,
        document: document,
        createCanvas: createMainCanvas,
        dispatch: dispatch
    };
};

module.exports = Install;

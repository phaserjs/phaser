# WeChat Mini Game

Phaser 4.3 includes an opt-in WeChat Mini Game bundle. It supplies the browser
globals needed during Phaser startup and connects the game canvas, touch input,
asset requests, and app visibility to the WeChat runtime.

## Build

Run `npm run dist`. This produces `dist/phaser-wechat.js` alongside the normal
browser bundles. In a Mini Game project, import that entry instead of
`phaser`:

```javascript
var Phaser = require('phaser/wechat');
```

The WeChat bundle must be the first Phaser entry loaded by the game. It requires
`wx.createCanvas`, `wx.createOffscreenCanvas`, `wx.createImage`, and the WeChat
touch and request APIs.

## Game configuration

Provide an explicit renderer because the Mini Game runtime is not a browser:

```javascript
var game = new Phaser.Game({
    type: Phaser.WEBGL,
    customEnvironment: true,
    width: 750,
    height: 1334,
    input: {
        keyboard: false,
        mouse: false,
        touch: true
    },
    scene: [ BootScene, GameScene ]
});
```

Phaser image files use `wx.createImage`; text and array-buffer files use the
adapter's asynchronous `wx.request` implementation. Use URLs and file locations
that the target Mini Game runtime can access, and configure its permitted
download domains for network assets.

## Runtime limitations

The WeChat runtime does not provide a browser DOM. Phaser DOM Element game
objects, video game objects, CSS/script loader files, browser fullscreen, and
other APIs that require real HTML elements are not available through this
adapter. Audio support depends on the runtime's Web Audio implementation; pass
an initialized audio context in the Phaser audio config when required by the
target base library. Blob-based loader files and APIs that depend on browser
object URLs are also unavailable. These features need native Mini Game
implementations and are not made browser-compatible by the adapter.

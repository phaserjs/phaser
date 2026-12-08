/**
 * @typedef {object} Phaser.Types.Tilemaps.MapDataConfig
 * @since 3.0.0
 * 
 * @property {string} [name='map'] - The key in the Phaser cache that corresponds to the loaded tilemap data.
 * @property {number} [width=0] - The width of the entire tilemap.
 * @property {number} [height=0] - The height of the entire tilemap.
 * @property {boolean} [infinite=false] - If the map is infinite or not.
 * @property {number} [tileWidth=0] - The width of the tiles.
 * @property {number} [tileHeight=0] - The height of the tiles.
 * @property {number} [widthInPixels] - The width in pixels of the entire tilemap.
 * @property {number} [heightInPixels] - The height in pixels of the entire tilemap.
 * @property {number} [format] - The format of the Tilemap, as defined in Tiled.
 * @property {Phaser.Tilemaps.OrientationType} [orientation] - The orientation of the map data (i.e. orthogonal, isometric, hexagonal), as one of the `Phaser.Tilemaps.Orientation` constants. Default `ORTHOGONAL`. A string, such as 'isometric', is not converted. Use `Phaser.Tilemaps.Parsers.FromOrientationString` for that.
 * @property {string} [renderOrder] - Determines the draw order of tilemap. Default is right-down.
 * @property {number} [version] - The version of Tiled the map uses.
 * @property {number} [properties] - Map specific properties (can be specified in Tiled).
 * @property {Phaser.Tilemaps.LayerData[]} [layers] - The layers of the tilemap.
 * @property {array} [images] - An array of Tiled Image Layers.
 * @property {object} [objects] - An array of Tiled Object Layers.
 * @property {object} [collision] - An object containing collision data for the map.
 * @property {Phaser.Tilemaps.Tileset[]} [tilesets] - The tilesets the map uses.
 * @property {array} [imageCollections] - The collection of images the map uses(specified in Tiled).
 * @property {array} [tiles] - Array of Tile instances.
 * @property {number} [hexSideLength=0] - The length of the horizontal sides of the hexagon. Only used for hexagonal orientation Tilemaps.
 * @property {string} [staggerAxis='y'] - The Stagger Axis as defined in Tiled. Only used for hexagonal orientation Tilemaps.
 * @property {string} [staggerIndex='odd'] - The Stagger Index as defined in Tiled. Either 'odd' or 'even'. Only used for hexagonal orientation Tilemaps.
 */

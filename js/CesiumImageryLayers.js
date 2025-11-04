// js/cesiumimagerylayers.js
// Cesium影像图层管理类
export default class CesiumImageryLayers {
    /**
     * 构造函数
     * @param {Cesium.Viewer} viewer - Cesium Viewer实例
     */
    constructor(viewer) {
        if (!viewer) throw new Error('Cesium Viewer实例不能为空');
        this.viewer = viewer;
        this.layers = viewer.scene.imageryLayers;
        this._idMap = new Map(); // id映射到图层信息
        this._nextId = 1;
    }

    // 生成唯一图层ID
    _generateId() {
        return `layer-${this._nextId++}`;
    }

    /**
     * 通过URL添加ArcGIS MapServer图层
     * @param {string} url - ArcGIS服务地址
     * @param {Object} options - 配置选项
     * @returns {Promise<string>} 图层ID
     */
    async addByUrl(url, options = {}) {
        try {
            const provider = await Cesium.ArcGisMapServerImageryProvider.fromUrl(url, {
                enablePickFeatures: false // 禁用要素拾取提升性能
            });

            const layer = this.layers.addImageryProvider(provider, options.layerOptions);
            const id = this._generateId();
            this._idMap.set(id, {
                layer,
                providerType: 'ArcGisMapServerImageryProvider',
                url,
                info: options
            });
            return id;
        } catch (error) {
            console.error('ArcGIS图层加载失败:', error);
            throw new Error(`ArcGIS图层加载失败: ${error.message}`);
        }
    }

    /**
     * 按类型添加图层
     * @param {string} type - 图层类型
     * @param {Object} options - 配置参数
     * @returns {Promise<string>} 图层ID
     */
    async addByType(type, options = {}) {
        try {
            let provider;

            // ArcGIS地图服务
            if (type === 'ArcGisMapServer') {
                if (!options.url) throw new Error('ArcGisMapServer需要url参数');
                provider = await Cesium.ArcGisMapServerImageryProvider.fromUrl(options.url, {
                    enablePickFeatures: false
                });

                // URL模板图层
            } else if (type === 'TileUrlTemplate') {
                if (!options.urlTemplate) throw new Error('TileUrlTemplate需要urlTemplate参数');
                provider = new Cesium.UrlTemplateImageryProvider({
                    url: options.urlTemplate,
                    minimumLevel: options.minimumLevel || 0,
                    maximumLevel: options.maximumLevel || 18,
                    credit: options.credit,
                    tileWidth: options.tileWidth || 256,
                    tileHeight: options.tileHeight || 256,
                    subdomains: options.subdomains || ['a', 'b', 'c']
                });

                // WMTS服务
            } else if (type === 'WMTS') {
                if (!options.url) throw new Error('WMTS需要url参数');
                if (!options.layer) throw new Error('WMTS需要layer参数');
                if (!options.tileMatrixSetID) throw new Error('WMTS需要tileMatrixSetID参数');
                provider = new Cesium.WebMapTileServiceImageryProvider({
                    url: options.url,
                    layer: options.layer,
                    style: options.style || 'default',
                    format: options.format || 'image/png',
                    tileMatrixSetID: options.tileMatrixSetID,
                    maximumLevel: options.maximumLevel || 18,
                    credit: options.credit
                });

            } else {
                throw new Error('不支持的图层类型: ' + type);
            }

            // 等待图层就绪
            await provider.readyPromise;

            const layer = this.layers.addImageryProvider(provider, options.layerOptions);
            const id = this._generateId();
            this._idMap.set(id, {
                layer,
                providerType: type,
                info: options
            });

            return id;

        } catch (error) {
            console.error(`${type}图层加载失败:`, error);
            throw new Error(`${type}图层加载失败: ${error.message}`);
        }
    }

    /**
     * 删除指定图层
     * @param {string} id - 图层ID
     * @returns {boolean} 是否删除成功
     */
    removeLayerById(id) {
        const rec = this._idMap.get(id);
        if (!rec) {
            console.warn(`图层不存在: ${id}`);
            return false;
        }
        try {
            this.layers.remove(rec.layer, true);
            this._idMap.delete(id);
            console.log(`图层删除成功: ${id}`);
            return true;
        } catch (error) {
            console.error('图层删除失败:', error);
            return false;
        }
    }

    /**
     * 图层上移
     * @param {string} id - 图层ID
     * @returns {boolean} 是否移动成功
     */
    moveLayerUp(id) {
        const rec = this._idMap.get(id);
        if (!rec) return false;

        const currentIndex = this.layers.indexOf(rec.layer);
        if (currentIndex < this.layers.length - 1) {
            this.layers.raise(rec.layer);
            return true;
        }
        return false;
    }

    /**
     * 图层下移
     * @param {string} id - 图层ID
     * @returns {boolean} 是否移动成功
     */
    moveLayerDown(id) {
        const rec = this._idMap.get(id);
        if (!rec) return false;

        const currentIndex = this.layers.indexOf(rec.layer);
        if (currentIndex > 0) {
            this.layers.lower(rec.layer);
            return true;
        }
        return false;
    }

    /**
     * 图层置顶
     * @param {string} id - 图层ID
     * @returns {boolean} 是否操作成功
     */
    setLayerTop(id) {
        const rec = this._idMap.get(id);
        if (!rec) return false;

        this.layers.raiseToTop(rec.layer);
        return true;
    }

    /**
     * 图层置底
     * @param {string} id - 图层ID
     * @returns {boolean} 是否操作成功
     */
    setLayerBottom(id) {
        const rec = this._idMap.get(id);
        if (!rec) return false;

        this.layers.lowerToBottom(rec.layer);
        return true;
    }

    /**
     * 删除所有图层
     * @returns {boolean} 是否删除成功
     */
    removeAllLayers() {
        const layerCount = this._idMap.size;
        if (layerCount === 0) {
            return true;
        }

        const ids = Array.from(this._idMap.keys());
        for (const id of ids) {
            this.removeLayerById(id);
        }

        return true;
    }

    /**
     * 获取所有图层信息
     * @returns {Array} 图层信息数组
     */
    listLayers() {
        const out = [];
        for (const [id, rec] of this._idMap) {
            const index = this.layers.indexOf(rec.layer);
            out.push({
                id,
                index,
                providerType: rec.providerType,
                info: rec.info
            });
        }
        return out;
    }

    /**
     * 获取最后添加的图层ID
     * @returns {string|null} 图层ID
     */
    getLastLayerId() {
        if (this._idMap.size === 0) return null;
        const layers = this.listLayers();
        return layers[layers.length - 1]?.id || null;
    }
}
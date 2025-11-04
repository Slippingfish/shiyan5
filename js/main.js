// js/main.js
// Cesium影像图层实验主程序
import CesiumImageryLayers from './cesiumimagerylayers.js';

// 设置Cesium访问令牌
Cesium.Ion.defaultAccessToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJqdGkiOiI5Y2IxMDI3NS0wMTI0LTQwNmItOTFlMC1kMDEyNzY2YzFkODgiLCJpZCI6MzM3ODA3LCJpYXQiOjE3NjIxMzIxOTh9.1tYl01rBG7Clvp-zNIRARKRUCb3un3xcfgUc6yWyKGs';

document.addEventListener('DOMContentLoaded', function() {
    // 初始化Cesium场景
    const viewer = new Cesium.Viewer('cesiumContainer', {
        timeline: false,
        animation: false,
        baseLayerPicker: false,
        geocoder: false
    });

    // 图层管理器实例
    const layerManager = new CesiumImageryLayers(viewer);

    // 已添加图层ID列表
    let addedLayerIds = [];

    // 示例服务地址
    const sampleServices = {
        arcgisImagery: 'https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer',
        arcgisStreet: 'https://services.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer',
        osm: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
    };

    // 更新图层状态到控制台
    function updateLayerStatus() {
        const layers = layerManager.listLayers();
        console.log('当前图层:', layers);
    }

    // 获取最后添加的图层ID
    function getLastLayerId() {
        return addedLayerIds.length > 0 ? addedLayerIds[addedLayerIds.length - 1] : null;
    }

    // URL方式添加图层
    document.getElementById('addUrlBtn').addEventListener('click', async () => {
        try {
            const id = await layerManager.addByUrl(sampleServices.arcgisImagery);
            addedLayerIds.push(id);
            updateLayerStatus();
            alert(`URL图层添加成功，ID: ${id}\n当前图层数: ${addedLayerIds.length}`);
        } catch (e) {
            console.error('URL图层添加失败:', e);
            alert('添加失败：' + e.message);
        }
    });

    // 类型方式添加图层
    document.getElementById('addTypeBtn').addEventListener('click', async () => {
        try {
            // ArcGIS街道图
            const id1 = await layerManager.addByType('ArcGisMapServer', {
                url: sampleServices.arcgisStreet
            });

            // OSM图层
            const id2 = await layerManager.addByType('TileUrlTemplate', {
                urlTemplate: sampleServices.osm,
                minimumLevel: 0,
                maximumLevel: 19,
                credit: '© OpenStreetMap contributors'
            });

            addedLayerIds.push(id1, id2);
            updateLayerStatus();
            alert(`示例图层添加成功:\nArcGIS街道: ${id1}\nOSM: ${id2}\n当前图层数: ${addedLayerIds.length}`);
        } catch (e) {
            console.error('类型图层添加失败:', e);
            alert('添加失败：' + e.message);
        }
    });

    // 删除指定图层
    document.getElementById('removeLayerBtn').addEventListener('click', () => {
        const lastId = getLastLayerId();
        if (!lastId) {
            alert('请先添加图层');
            return;
        }

        const ok = layerManager.removeLayerById(lastId);
        if (ok) {
            const index = addedLayerIds.indexOf(lastId);
            if (index > -1) {
                addedLayerIds.splice(index, 1);
            }
            updateLayerStatus();
            alert(`图层删除成功: ${lastId}\n剩余图层数: ${addedLayerIds.length}`);
        } else {
            alert('删除失败：图层不存在');
        }
    });

    // 图层上移
    document.getElementById('moveUpBtn').addEventListener('click', () => {
        const lastId = getLastLayerId();
        if (!lastId) {
            alert('请先添加图层');
            return;
        }

        const ok = layerManager.moveLayerUp(lastId);
        updateLayerStatus();
        alert(ok ? '图层上移成功' : '图层已在顶部');
    });

    // 图层下移
    document.getElementById('moveDownBtn').addEventListener('click', () => {
        const lastId = getLastLayerId();
        if (!lastId) {
            alert('请先添加图层');
            return;
        }

        const ok = layerManager.moveLayerDown(lastId);
        updateLayerStatus();
        alert(ok ? '图层下移成功' : '图层已在底部');
    });

    // 图层置顶
    document.getElementById('setTopBtn').addEventListener('click', () => {
        const lastId = getLastLayerId();
        if (!lastId) {
            alert('请先添加图层');
            return;
        }

        layerManager.setLayerTop(lastId);
        updateLayerStatus();
        alert('图层置顶成功');
    });

    // 图层置底
    document.getElementById('setBottomBtn').addEventListener('click', () => {
        const lastId = getLastLayerId();
        if (!lastId) {
            alert('请先添加图层');
            return;
        }

        layerManager.setLayerBottom(lastId);
        updateLayerStatus();
        alert('图层置底成功');
    });

    // 删除所有图层
    document.getElementById('removeAllBtn').addEventListener('click', () => {
        if (addedLayerIds.length === 0) {
            alert('没有可删除的图层');
            return;
        }

        layerManager.removeAllLayers();
        addedLayerIds = [];
        updateLayerStatus();
        alert('所有图层已删除');
    });

    // 右键面板功能
    const handler = new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas);
    const panel = document.getElementById('contextPanel');
    const panelContent = document.getElementById('panelContent');

    // 显示右键面板
    function showPanelAtPosition(x, y, text) {
        panel.style.left = `${x}px`;
        panel.style.top = `${y}px`;
        panelContent.innerText = text || '右键菜单（点击关闭）';
        panel.style.display = 'block';
    }

    // 隐藏右键面板
    function hidePanel() {
        panel.style.display = 'none';
    }

    // 右键点击事件
    handler.setInputAction(function (click) {
        const pos = click.position;

        // 获取点击位置坐标
        const cartesian = viewer.camera.pickEllipsoid(pos, viewer.scene.globe.ellipsoid);
        if (cartesian) {
            const cartographic = Cesium.Cartographic.fromCartesian(cartesian);
            const lon = Cesium.Math.toDegrees(cartographic.longitude).toFixed(6);
            const lat = Cesium.Math.toDegrees(cartographic.latitude).toFixed(6);

            showPanelAtPosition(pos.x + 10, pos.y + 10,
                `位置信息:\n经度: ${lon}°\n纬度: ${lat}°\n图层数: ${addedLayerIds.length}\n点击关闭`);
        } else {
            showPanelAtPosition(pos.x + 10, pos.y + 10,
                `右键位置\n图层数: ${addedLayerIds.length}\n点击关闭`);
        }
    }, Cesium.ScreenSpaceEventType.RIGHT_CLICK);

    // 点击面板关闭
    panel.addEventListener('click', (e) => {
        hidePanel();
        e.stopPropagation();
    });

    // 地图点击关闭面板
    handler.setInputAction(function () {
        hidePanel();
    }, Cesium.ScreenSpaceEventType.LEFT_CLICK);

    // 阻止默认右键菜单
    viewer.container.addEventListener('contextmenu', function (e) {
        e.preventDefault();
    });

    console.log('Cesium影像图层实验初始化完成');
});
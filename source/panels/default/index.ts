import { readFileSync, writeFileSync } from 'fs-extra';
import { join, basename, extname, dirname } from 'path';

/**
 * 创建 Plist XML 文件内容
 */
function createPlistXml(textureName: string, width: number, height: number, row: number, col: number) {
    const itemWidth = Math.floor(width / col);
    const itemHeight = Math.floor(height / row);
    let frames = "";

    for (let r = 0; r < row; r++) {
        for (let c = 0; c < col; c++) {
            const name = `${basename(textureName, extname(textureName))}_${r}_${c}.png`;
            const x = c * itemWidth;
            const y = r * itemHeight;
            frames += `
            <key>${name}</key>
            <dict>
                <key>frame</key>
                <string>{{${x},${y}},{${itemWidth},${itemHeight}}}</string>
                <key>offset</key>
                <string>{0,0}</string>
                <key>rotated</key>
                <false/>
                <key>sourceColorRect</key>
                <string>{{0,0},{${itemWidth},${itemHeight}}}</string>
                <key>sourceSize</key>
                <string>{${itemWidth},${itemHeight}}</string>
            </dict>`;
        }
    }

    return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple Computer//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
    <dict>
        <key>frames</key>
        <dict>
            ${frames}
        </dict>
        <key>metadata</key>
        <dict>
            <key>format</key>
            <integer>2</integer>
            <key>realTextureFileName</key>
            <string>${textureName}</string>
            <key>size</key>
            <string>{${width},${height}}</string>
            <key>textureFileName</key>
            <string>${textureName}</string>
        </dict>
    </dict>
</plist>`;
}

// 当前选中的图片文件路径
let currentFilePath = '';

module.exports = Editor.Panel.define({
    listeners: {
        show() { console.log('切图工具面板已显示'); },
        hide() { console.log('切图工具面板已隐藏'); },
    },
    template: readFileSync(join(__dirname, '../../../static/template/default/index.html'), 'utf-8'),
    style: readFileSync(join(__dirname, '../../../static/style/default/index.css'), 'utf-8'),

    $: {
        app: '#app',
        fileInfo: '#file-info',
        targetInfo: '#target-info',
        rowInput: '#row-input',
        colInput: '#col-input',
        btnGen: '#btn-gen',
    },

    methods: {

        /**
         * 接收从 Main Process 传来的图片 UUID
         */
        async setTargetUuid(uuid: string) {
            console.log('[面板] 收到图片 UUID:', uuid);

            // 通过 UUID 查询真实文件路径
            const result = await Editor.Message.request('asset-db', 'query-path', uuid);
            if (!result) {
                console.error('无法查询到文件路径');
                return;
            }

            currentFilePath = result;
            console.log('[面板] 图片路径:', currentFilePath);
        },

        /**
         * 执行切图生成
         */
        async executeGeneration() {
            if (!currentFilePath) {
                console.warn('未指定图片！');
                return;
            }

            const row = parseInt((this.$.rowInput as HTMLInputElement).value) || 1;
            const col = parseInt((this.$.colInput as HTMLInputElement).value) || 1;

            if (row < 1 || col < 1) {
                return;
            }

            try {
                // 加载图片获取尺寸
                const img = new Image();
                img.src = currentFilePath;

                await new Promise((resolve, reject) => {
                    img.onload = resolve;
                    img.onerror = reject;
                });

                const width = img.width;
                const height = img.height;
                const fileName = basename(currentFilePath);
                const targetDir = dirname(currentFilePath);

                // 生成 Plist XML
                const xmlContent = createPlistXml(fileName, width, height, row, col);
                const plistPath = join(targetDir, fileName.replace(extname(fileName), '.plist'));

                // 写入文件
                writeFileSync(plistPath, xmlContent, 'utf-8');
                console.log(`[切图工具] Plist 文件已生成: ${plistPath}`);

                // 刷新资源数据库
                await Editor.Message.request('asset-db', 'refresh-asset', 'db://assets/');

            } catch (err) {
                console.error('[切图工具] 生成失败:', err);
            }
        }
    },

    ready() {
        // 绑定生成按钮点击事件
        const btn = this.$.btnGen as HTMLElement;
        if (btn) {
            btn.addEventListener('click', () => {
                this.executeGeneration();
            });
        }
    },

    beforeClose() { },
    close() { },
});
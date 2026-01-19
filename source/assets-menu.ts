import { AssetInfo } from "@cocos/creator-types/editor/packages/asset-db/@types/public";
import packageJSON from '../package.json';
import { toi18n } from "./util";

export default {
  onAssetMenu,
}

export function onAssetMenu(assetInfo: AssetInfo) {
  console.log('onAssetMenu', assetInfo);
  const isImage = !assetInfo.isDirectory && assetInfo.type === 'cc.ImageAsset';
  if (isImage)
    return [
      {
        label: toi18n('menu'),
        enabled: isImage,
        async click() {
          await Editor.Panel.open(packageJSON.name, assetInfo.uuid);
          Editor.Message.send(packageJSON.name, 'set-target-uuid', assetInfo.uuid);
        },
      },
    ];

  return [];
};
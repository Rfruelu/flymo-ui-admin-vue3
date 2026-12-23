import { Boot } from '@wangeditor-next/editor'
import processRecordModule from './printTemplateModule'
import mentionModule from '@wangeditor-next/plugin-mention'

let registered = false // 是否已注册

// 注册：要在创建编辑器之前注册，且只能注册一次，不可重复注册
export const setupWangEditorPlugin = () => {
  if (registered) {
    return
  }
  Boot.registerModule(processRecordModule)
  Boot.registerModule(mentionModule)
  registered = true
}

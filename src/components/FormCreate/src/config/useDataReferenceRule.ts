import { generateUUID } from '@/utils'
import { localeProps, makeRequiredRule } from '@/components/FormCreate/src/utils'

export const useDataReferenceRule = () => {
  const label = '数据引用'
  const name = 'DataReference'
  return {
    icon: 'icon-link',
    label,
    name,
    rule() {
      return {
        type: name,
        field: generateUUID(),
        title: label,
        info: '',
        $required: false,
        props: {
          sourceNodeCode: '',
          outputCode: '',
          styleScope: 'ALL',
          styleId: null,
          refreshMode: 'manual',
          expectedDataType: 'ImageAsset[]'
        }
      }
    },
    props(_, { t }) {
      return localeProps(t, name + '.props', [
        makeRequiredRule(),
        {
          type: 'input',
          field: 'sourceNodeCode',
          title: '来源节点',
          value: '',
          info: '上游节点编码，如 STYLING_PLAN_OUTPUT'
        },
        {
          type: 'input',
          field: 'outputCode',
          title: '组件输出编码',
          value: '',
          info: '上游组件的输出编码，如 images'
        },
        {
          type: 'select',
          field: 'styleScope',
          title: '款式范围',
          value: 'ALL',
          options: [
            { label: '全部款式', value: 'ALL' },
            { label: '指定款式', value: 'STYLE' }
          ]
        },
        {
          type: 'inputNumber',
          field: 'styleId',
          title: '指定款式 ID',
          value: null,
          props: { min: 0 }
        },
        {
          type: 'select',
          field: 'refreshMode',
          title: '刷新方式',
          value: 'manual',
          options: [
            { label: '手动', value: 'manual' },
            { label: '自动', value: 'auto' }
          ]
        },
        {
          type: 'input',
          field: 'expectedDataType',
          title: '声明数据类型',
          value: 'ImageAsset[]',
          info: '与上游输出 dataType 不符时后端返回 OUTPUT_TYPE_MISMATCH'
        }
      ])
    }
  }
}
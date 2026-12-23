<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle" width="600">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="80px"
    >
      <el-form-item label="素材分类" prop="categoryId">
        <el-select
          v-model="formData.categoryId"
          :disabled="!!fixedCategoryId"
          placeholder="请选择素材分类"
          class="!w-240px"
        >
          <el-option
            v-for="item in categories"
            :key="item.id"
            :label="`${item.name}（${getMaterialTypeLabel(item.type)}）`"
            :value="item.id"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="素材文件">
        <el-upload
          ref="uploadRef"
          v-model:file-list="fileList"
          :accept="accept"
          :auto-upload="false"
          :limit="1"
          :on-change="handleFileChange"
          :on-exceed="handleExceed"
          class="w-full"
          drag
        >
          <Icon icon="ep:upload-filled" :size="40" />
          <div class="el-upload__text">将文件拖到此处，或<em>点击选择</em></div>
          <template #tip>
            <div class="el-upload__tip"> 支持 {{ accept }} 格式，大小不超过 {{ maxSize }}MB </div>
          </template>
        </el-upload>
      </el-form-item>
      <el-form-item label="素材名称" prop="name">
        <el-input v-model="formData.name" placeholder="请输入素材名称" />
      </el-form-item>
      <el-form-item label="分辨率" prop="resolution">
        <el-input v-model="formData.resolution" placeholder="如 2048x2048，选择文件后自动识别" />
      </el-form-item>
      <el-form-item label="款号" prop="styleNo">
        <el-input v-model="formData.styleNo" placeholder="服装类素材请填写款号" />
      </el-form-item>
      <el-form-item label="颜色" prop="color">
        <el-input v-model="formData.color" placeholder="服装类素材请填写颜色" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>

<script setup lang="ts">
import type {
  FormInstance,
  FormRules,
  UploadInstance,
  UploadProps,
  UploadRawFile,
  UploadUserFile
} from 'element-plus'
import { genFileId } from 'element-plus'
import * as FileApi from '@/api/infra/file'
import * as MaterialApi from '@/api/flymoo/material'
import type { MaterialCategoryRespVO } from '@/api/flymoo/materialCategory'
import {
  MATERIAL_SOURCE_PROP,
  MATERIAL_SOURCE_UPLOAD,
  MATERIAL_TYPE_IMAGE,
  MATERIAL_TYPE_VIDEO,
  getMaterialTypeLabel
} from './constants'

defineOptions({ name: 'FlymooMaterialUploadForm' })

const props = withDefaults(
  defineProps<{
    categories: MaterialCategoryRespVO[]
    fixedCategoryId?: number
    source?: number
  }>(),
  { source: MATERIAL_SOURCE_UPLOAD }
)

const message = useMessage()

const UPLOAD_DIRECTORY = 'flymoo/material'
const ACCEPT_MAP: Record<number, string> = {
  [MATERIAL_TYPE_IMAGE]: '.jpg,.jpeg,.png,.gif,.webp,.bmp',
  [MATERIAL_TYPE_VIDEO]: '.mp4,.mov,.webm,.avi,.mkv'
}
const MAX_SIZE_MAP: Record<number, number> = {
  [MATERIAL_TYPE_IMAGE]: 20,
  [MATERIAL_TYPE_VIDEO]: 200
}

const dialogVisible = ref(false)
const formLoading = ref(false)
const formRef = ref<FormInstance>()
const uploadRef = ref<UploadInstance>()
const fileList = ref<UploadUserFile[]>([])
const formData = ref<{
  categoryId?: number
  name: string
  resolution: string
  styleNo: string
  color: string
}>({
  name: '',
  resolution: '',
  styleNo: '',
  color: ''
})
const formRules = reactive<FormRules>({
  categoryId: [{ required: true, message: '素材分类不能为空', trigger: 'change' }],
  name: [{ required: true, message: '素材名称不能为空', trigger: 'blur' }]
})

const dialogTitle = computed(() =>
  props.source === MATERIAL_SOURCE_PROP ? '上传道具' : '上传素材'
)
const selectedType = computed(
  () =>
    props.categories.find((item) => item.id === formData.value.categoryId)?.type ??
    MATERIAL_TYPE_IMAGE
)
const accept = computed(() => ACCEPT_MAP[selectedType.value] ?? ACCEPT_MAP[MATERIAL_TYPE_IMAGE])
const maxSize = computed(
  () => MAX_SIZE_MAP[selectedType.value] ?? MAX_SIZE_MAP[MATERIAL_TYPE_IMAGE]
)

const isAccepted = (file: File) =>
  accept.value.split(',').some((ext) => file.name.toLowerCase().endsWith(ext))

const detectResolution = (file: File, type: number): Promise<string> =>
  new Promise((resolve) => {
    const url = URL.createObjectURL(file)
    const done = (resolution: string) => {
      URL.revokeObjectURL(url)
      resolve(resolution)
    }
    if (type === MATERIAL_TYPE_VIDEO) {
      const video = document.createElement('video')
      video.preload = 'metadata'
      video.onloadedmetadata = () =>
        done(
          video.videoWidth && video.videoHeight ? `${video.videoWidth}x${video.videoHeight}` : ''
        )
      video.onerror = () => done('')
      video.src = url
      return
    }
    const image = new Image()
    image.onload = () => done(`${image.naturalWidth}x${image.naturalHeight}`)
    image.onerror = () => done('')
    image.src = url
  })

const fillFromFile = async (file: File) => {
  formData.value.name = file.name.replace(/\.[^.]+$/, '')
  formData.value.resolution = ''
  const resolution = await detectResolution(file, selectedType.value)
  if (!formData.value.resolution) formData.value.resolution = resolution
}

const handleFileChange: UploadProps['onChange'] = (file) => {
  if (!file.raw || file.status !== 'ready') return
  if (!isAccepted(file.raw)) {
    message.error(`仅支持 ${accept.value} 格式的文件`)
    uploadRef.value?.handleRemove(file)
    return
  }
  if (file.raw.size > maxSize.value * 1024 * 1024) {
    message.error(`文件大小不能超过 ${maxSize.value}MB`)
    uploadRef.value?.handleRemove(file)
    return
  }
  fillFromFile(file.raw)
}

const handleExceed: UploadProps['onExceed'] = (files) => {
  uploadRef.value?.clearFiles()
  const file = files[0] as UploadRawFile
  file.uid = genFileId()
  uploadRef.value?.handleStart(file)
}

// 换分类可能改变素材类型，已选文件不再匹配时清掉，避免图片传到视频分类
watch(selectedType, () => {
  const raw = fileList.value[0]?.raw
  if (raw && !isAccepted(raw)) {
    uploadRef.value?.clearFiles()
    formData.value.resolution = ''
  }
})

const open = async (categoryId?: number) => {
  dialogVisible.value = true
  fileList.value = []
  formData.value = {
    categoryId: props.fixedCategoryId ?? categoryId,
    name: '',
    resolution: '',
    styleNo: '',
    color: ''
  }
  await nextTick()
  uploadRef.value?.clearFiles()
  formRef.value?.clearValidate()
}
defineExpose({ open })

const emit = defineEmits<{ success: [material: { id: number; fileUrl: string; name: string }] }>()
const submitForm = async () => {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return
  const rawFile = fileList.value[0]?.raw
  if (!rawFile) {
    message.error('请选择要上传的文件')
    return
  }
  formLoading.value = true
  try {
    const res = (await FileApi.updateFile({
      file: rawFile,
      directory: UPLOAD_DIRECTORY
    })) as { code: number; data: string; msg?: string }
    if (res.code !== 0 || !res.data) {
      message.error(res.msg || '文件上传失败，请重新上传')
      return
    }
    const materialId = await MaterialApi.saveMaterial({
      ...formData.value,
      categoryId: formData.value.categoryId!,
      fileUrl: res.data,
      source: props.source
    })
    message.success('上传成功')
    dialogVisible.value = false
    emit('success', { id: materialId, fileUrl: res.data, name: formData.value.name })
  } finally {
    formLoading.value = false
  }
}
</script>

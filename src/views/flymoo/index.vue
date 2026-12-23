<template>
  <ContentWrap title="飞飞牛 · 商品上新">
    <el-descriptions :column="1" border>
      <el-descriptions-item label="模块状态">
        <el-tag :type="status === 'UP' ? 'success' : 'danger'">{{ status || '未获取' }}</el-tag>
      </el-descriptions-item>
    </el-descriptions>
    <el-button class="mt-15px" type="primary" :loading="loading" @click="loadHealth">
      <Icon icon="ep:refresh" class="mr-5px" />刷新
    </el-button>
  </ContentWrap>
</template>

<script setup lang="ts">
import { getFlymooHealth } from '@/api/flymoo/health'

defineOptions({ name: 'FlymooHealth' })

const status = ref('')
const loading = ref(false)

const loadHealth = async () => {
  loading.value = true
  try {
    const data = await getFlymooHealth()
    status.value = data?.status ?? ''
  } finally {
    loading.value = false
  }
}

onMounted(loadHealth)
</script>

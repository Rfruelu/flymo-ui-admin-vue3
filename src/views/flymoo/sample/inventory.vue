<template>
  <ContentWrap>
    <el-form
      ref="queryFormRef"
      class="-mb-15px"
      :model="queryParams"
      :inline="true"
      label-width="80px"
    >
      <el-form-item label="盘点单号" prop="inventoryNo">
        <el-input
          v-model="queryParams.inventoryNo"
          placeholder="请输入盘点单号"
          clearable
          class="!w-200px"
          @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item label="状态" prop="status">
        <el-select v-model="queryParams.status" placeholder="请选择状态" clearable class="!w-140px">
          <el-option
            v-for="item in SAMPLE_INVENTORY_STATUS_OPTIONS"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" />搜索</el-button>
        <el-button @click="resetQuery"><Icon icon="ep:refresh" class="mr-5px" />重置</el-button>
        <el-button
          type="primary"
          plain
          v-hasPermi="['flymoo:sample-inventory:create']"
          @click="openCreate"
        >
          <Icon icon="ep:plus" class="mr-5px" />新建盘点单
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <ContentWrap>
    <el-table v-loading="loading" :data="list">
      <el-table-column label="盘点单号" align="center" prop="inventoryNo" min-width="200" />
      <el-table-column label="仓位范围" align="center" prop="scopeLocation" width="110">
        <template #default="{ row }">{{ row.scopeLocation || '全部仓位' }}</template>
      </el-table-column>
      <el-table-column label="状态" align="center" prop="status" width="90">
        <template #default="{ row }">
          <el-tag :type="getSampleInventoryStatusTag(row.status)">
            {{ row.statusName }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="应盘" align="center" prop="itemCount" width="80" />
      <el-table-column label="已盘" align="center" prop="scannedCount" width="80" />
      <el-table-column label="差异" align="center" prop="diffCount" width="80" />
      <el-table-column label="创建人" align="center" prop="operatorId" width="90" />
      <el-table-column label="完成时间" align="center" prop="completedTime" width="170">
        <template #default="{ row }">{{ formatNullableDate(row.completedTime) }}</template>
      </el-table-column>
      <el-table-column label="创建时间" align="center" prop="createTime" width="170">
        <template #default="{ row }">{{ formatNullableDate(row.createTime) }}</template>
      </el-table-column>
      <el-table-column label="备注" align="center" prop="remark" min-width="120" show-overflow-tooltip />
      <el-table-column label="操作" align="center" width="100" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" @click="openDetail(row.id)">详情</el-button>
        </template>
      </el-table-column>
    </el-table>
    <Pagination
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      :total="total"
      @pagination="getList"
    />
  </ContentWrap>

  <!-- 新建盘点单 -->
  <el-dialog v-model="createVisible" title="新建盘点单" width="480px">
    <el-form :model="createForm" label-width="90px">
      <el-form-item label="仓位范围">
        <el-input v-model="createForm.scopeLocation" placeholder="空=全部仓位" clearable />
      </el-form-item>
      <el-form-item label="备注">
        <el-input v-model="createForm.remark" type="textarea" :rows="2" maxlength="512" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="createVisible = false">取消</el-button>
      <el-button type="primary" :loading="createSubmitting" @click="submitCreate">创建</el-button>
    </template>
  </el-dialog>

  <!-- 盘点详情 -->
  <el-dialog v-model="detailVisible" title="盘点详情" width="1000px">
    <div v-if="detail" class="mb-12px">
      <el-descriptions :column="4" border size="small">
        <el-descriptions-item label="盘点单号">{{ detail.inventoryNo }}</el-descriptions-item>
        <el-descriptions-item label="仓位范围">
          {{ detail.scopeLocation || '全部仓位' }}
        </el-descriptions-item>
        <el-descriptions-item label="状态">
          <el-tag :type="getSampleInventoryStatusTag(detail.status)">
            {{ detail.statusName }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="进度">
          {{ detail.scannedCount }}/{{ detail.itemCount }}，差异 {{ detail.diffCount }}
        </el-descriptions-item>
        <el-descriptions-item label="创建人">{{ detail.operatorId }}</el-descriptions-item>
        <el-descriptions-item label="完成人">{{ detail.completedBy ?? '-' }}</el-descriptions-item>
        <el-descriptions-item label="完成时间">
          {{ formatNullableDate(detail.completedTime) }}
        </el-descriptions-item>
        <el-descriptions-item label="备注">{{ detail.remark || '-' }}</el-descriptions-item>
      </el-descriptions>
    </div>

    <el-form
      v-if="detail && detail.status === 10"
      :inline="true"
      class="mb-10px"
      @submit.prevent
    >
      <el-form-item label="样衣编码">
        <el-input
          v-model="scanForm.sampleCode"
          placeholder="请输入样衣编码"
          clearable
          class="!w-180px"
          @keyup.enter="handleScan"
        />
      </el-form-item>
      <el-form-item label="实盘仓位">
        <el-input
          v-model="scanForm.actualLocation"
          placeholder="空=与账面一致"
          clearable
          class="!w-160px"
        />
      </el-form-item>
      <el-form-item label="备注">
        <el-input v-model="scanForm.remark" placeholder="选填" clearable class="!w-160px" />
      </el-form-item>
      <el-form-item>
        <el-button
          type="primary"
          :loading="scanSubmitting"
          v-hasPermi="['flymoo:sample-inventory:scan']"
          @click="handleScan"
        >
          录入实盘
        </el-button>
        <el-button
          type="success"
          :loading="completeSubmitting"
          v-hasPermi="['flymoo:sample-inventory:complete']"
          @click="handleComplete"
        >
          完成盘点
        </el-button>
      </el-form-item>
    </el-form>

    <el-table v-loading="detailLoading" :data="detail?.items || []" max-height="420">
      <el-table-column label="样衣编码" align="center" prop="sampleCode" min-width="130" />
      <el-table-column label="账面状态" align="center" prop="expectedStatusName" width="90" />
      <el-table-column label="账面仓位" align="center" prop="expectedLocation" width="100" />
      <el-table-column label="已盘" align="center" prop="scanned" width="80">
        <template #default="{ row }">
          <el-tag :type="row.scanned ? 'success' : 'info'">{{ row.scanned ? '已盘' : '未盘' }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="实盘仓位" align="center" prop="actualLocation" width="100">
        <template #default="{ row }">{{ row.actualLocation || '-' }}</template>
      </el-table-column>
      <el-table-column label="盘点人" align="center" prop="scanOperatorId" width="90">
        <template #default="{ row }">{{ row.scanOperatorId ?? '-' }}</template>
      </el-table-column>
      <el-table-column label="盘点时间" align="center" prop="scanTime" width="170">
        <template #default="{ row }">{{ formatNullableDate(row.scanTime) }}</template>
      </el-table-column>
      <el-table-column label="差异" align="center" prop="diffType" width="100">
        <template #default="{ row }">
          <el-tag
            v-if="row.diffType"
            :type="SAMPLE_DIFF_TYPE_TAGS[row.diffType] || 'info'"
          >
            {{ row.diffTypeName || row.diffType }}
          </el-tag>
          <span v-else>-</span>
        </template>
      </el-table-column>
      <el-table-column label="备注" align="center" prop="remark" min-width="120" show-overflow-tooltip />
    </el-table>
  </el-dialog>
</template>

<script setup lang="ts">
import { formatNullableDate } from '@/utils/formatTime'
import * as SampleApi from '@/api/flymoo/sample'
import {
  SAMPLE_DIFF_TYPE_TAGS,
  SAMPLE_INVENTORY_STATUS_OPTIONS,
  getSampleInventoryStatusTag
} from '../constants'

defineOptions({ name: 'FlymooSampleInventory' })

const message = useMessage()

const loading = ref(true)
const total = ref(0)
const list = ref<SampleApi.SampleInventoryRespVO[]>([])
const queryParams = reactive<SampleApi.SampleInventoryPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  inventoryNo: '',
  status: undefined
})
const queryFormRef = ref()

const getList = async () => {
  loading.value = true
  try {
    const data = await SampleApi.getSampleInventoryPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

const handleQuery = () => {
  queryParams.pageNo = 1
  getList()
}

const resetQuery = () => {
  queryFormRef.value?.resetFields()
  queryParams.status = undefined
  handleQuery()
}

// ========== 新建 ==========
const createVisible = ref(false)
const createSubmitting = ref(false)
const createForm = reactive<SampleApi.SampleInventoryCreateReqVO>({
  scopeLocation: '',
  remark: ''
})

const openCreate = () => {
  createForm.scopeLocation = ''
  createForm.remark = ''
  createVisible.value = true
}

const submitCreate = async () => {
  createSubmitting.value = true
  try {
    const id = await SampleApi.createSampleInventory({ ...createForm })
    message.success('盘点单已创建')
    createVisible.value = false
    await getList()
    await openDetail(id)
  } finally {
    createSubmitting.value = false
  }
}

// ========== 详情/录入/完成 ==========
const detailVisible = ref(false)
const detailLoading = ref(false)
const detail = ref<SampleApi.SampleInventoryRespVO>()
const scanSubmitting = ref(false)
const completeSubmitting = ref(false)
const scanForm = reactive({
  sampleCode: '',
  actualLocation: '',
  remark: ''
})

const loadDetail = async (id: number) => {
  detailLoading.value = true
  try {
    detail.value = await SampleApi.getSampleInventory(id)
  } finally {
    detailLoading.value = false
  }
}

const openDetail = async (id: number) => {
  detailVisible.value = true
  scanForm.sampleCode = ''
  scanForm.actualLocation = ''
  scanForm.remark = ''
  await loadDetail(id)
}

const handleScan = async () => {
  if (!detail.value) return
  if (!scanForm.sampleCode.trim()) {
    message.warning('请输入样衣编码')
    return
  }
  scanSubmitting.value = true
  try {
    await SampleApi.scanSampleInventory({
      inventoryId: detail.value.id,
      sampleCode: scanForm.sampleCode.trim(),
      actualLocation: scanForm.actualLocation,
      remark: scanForm.remark
    })
    message.success('录入成功')
    scanForm.sampleCode = ''
    scanForm.actualLocation = ''
    scanForm.remark = ''
    await loadDetail(detail.value.id)
    await getList()
  } finally {
    scanSubmitting.value = false
  }
}

const handleComplete = async () => {
  if (!detail.value) return
  try {
    await message.confirm('确认完成盘点？完成后不能再录入。')
  } catch {
    return
  }
  completeSubmitting.value = true
  try {
    await SampleApi.completeSampleInventory({ inventoryId: detail.value.id })
    message.success('盘点完成')
    await loadDetail(detail.value.id)
    await getList()
  } finally {
    completeSubmitting.value = false
  }
}

onMounted(getList)
</script>

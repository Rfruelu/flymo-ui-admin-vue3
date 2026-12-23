<template>
  <ContentWrap>
    <el-form
      ref="queryFormRef"
      class="-mb-15px"
      :model="queryParams"
      :inline="true"
      label-width="80px"
    >
      <el-form-item label="样衣编码" prop="sampleCode">
        <el-input
          v-model="queryParams.sampleCode"
          placeholder="请输入样衣编码"
          clearable
          class="!w-180px"
          @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item label="款号" prop="styleNo">
        <el-input
          v-model="queryParams.styleNo"
          placeholder="请输入款号"
          clearable
          class="!w-160px"
          @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item label="颜色" prop="color">
        <el-input
          v-model="queryParams.color"
          placeholder="请输入颜色"
          clearable
          class="!w-140px"
          @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item label="状态" prop="status">
        <el-select v-model="queryParams.status" placeholder="请选择状态" clearable class="!w-140px">
          <el-option
            v-for="item in SAMPLE_STATUS_OPTIONS"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="仓位" prop="locationCode">
        <el-input
          v-model="queryParams.locationCode"
          placeholder="请输入仓位"
          clearable
          class="!w-140px"
          @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item label="借用人" prop="borrower">
        <el-input
          v-model="queryParams.borrower"
          placeholder="请输入借用人"
          clearable
          class="!w-140px"
          @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item label="仅看超期" prop="onlyOverdue">
        <el-switch v-model="queryParams.onlyOverdue" @change="handleQuery" />
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" />搜索</el-button>
        <el-button @click="resetQuery"><Icon icon="ep:refresh" class="mr-5px" />重置</el-button>
        <el-button
          type="primary"
          plain
          v-hasPermi="['flymoo:sample:create']"
          @click="openForm()"
        >
          <Icon icon="ep:plus" class="mr-5px" />新增样衣
        </el-button>
        <el-button
          type="warning"
          plain
          v-hasPermi="['flymoo:sample:return-board']"
          @click="openReturnBoard"
        >
          <Icon icon="ep:document" class="mr-5px" />退板规则
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <ContentWrap>
    <el-table v-loading="loading" :data="list" :row-class-name="rowClassName">
      <el-table-column label="样衣编码" align="center" prop="sampleCode" min-width="130" />
      <el-table-column label="款号" align="center" prop="styleNo" width="110" />
      <el-table-column label="颜色" align="center" prop="color" width="90" />
      <el-table-column
        label="款式名"
        align="center"
        prop="styleName"
        min-width="130"
        show-overflow-tooltip
      />
      <el-table-column label="状态" align="center" prop="status" width="90">
        <template #default="{ row }">
          <el-tag :type="getSampleStatusTag(row.status)">
            {{ row.statusName || getSampleStatusLabel(row.status) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="仓位" align="center" prop="locationCode" width="100" />
      <el-table-column label="借用人" align="center" prop="borrower" width="100">
        <template #default="{ row }">{{ row.borrower || '-' }}</template>
      </el-table-column>
      <el-table-column label="预计归还" align="center" prop="borrowDueTime" width="170">
        <template #default="{ row }">{{ formatNullableDate(row.borrowDueTime) }}</template>
      </el-table-column>
      <el-table-column label="入库时间" align="center" prop="inStockTime" width="170">
        <template #default="{ row }">{{ formatNullableDate(row.inStockTime) }}</template>
      </el-table-column>
      <el-table-column label="超期" align="center" prop="overdue" width="110">
        <template #default="{ row }">
          <el-tag v-if="row.overdue" type="danger">超期 {{ row.overdueDays }} 天</el-tag>
          <span v-else>-</span>
        </template>
      </el-table-column>
      <el-table-column
        label="操作"
        align="center"
        width="330"
        fixed="right"
      >
        <template #default="{ row }">
          <el-button
            v-if="canBorrow(row.status)"
            link
            type="primary"
            v-hasPermi="['flymoo:sample:transition']"
            @click="openTransition(row, 'BORROW')"
          >
            借出
          </el-button>
          <el-button
            v-if="canShoot(row.status)"
            link
            type="primary"
            v-hasPermi="['flymoo:sample:transition']"
            @click="openTransition(row, 'SHOOT')"
          >
            拍摄
          </el-button>
          <el-button
            v-if="canReturn(row.status)"
            link
            type="success"
            v-hasPermi="['flymoo:sample:transition']"
            @click="openTransition(row, 'RETURN')"
          >
            归还
          </el-button>
          <el-button
            v-if="canShelve(row.status)"
            link
            type="primary"
            v-hasPermi="['flymoo:sample:transition']"
            @click="openTransition(row, 'SHELVE')"
          >
            归位
          </el-button>
          <el-button
            v-if="canReturnBoard(row.status)"
            link
            type="warning"
            v-hasPermi="['flymoo:sample:transition']"
            @click="openTransition(row, 'RETURN_BOARD')"
          >
            退板
          </el-button>
          <el-button link type="primary" @click="openFlow(row)">留痕</el-button>
          <el-button
            link
            type="primary"
            v-hasPermi="['flymoo:sample:update']"
            @click="openForm(row)"
          >
            编辑
          </el-button>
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

  <!-- 新增/编辑样衣 -->
  <el-dialog v-model="formVisible" :title="formData.id ? '编辑样衣' : '新增样衣'" width="560px">
    <el-form ref="formRef" :model="formData" :rules="formRules" label-width="90px">
      <el-form-item label="关联款式" prop="styleId">
        <el-select
          v-model="formData.styleId"
          placeholder="请选择流程内现有款式"
          filterable
          class="!w-100%"
          :disabled="!!formData.id"
        >
          <el-option
            v-for="item in styleOptions"
            :key="item.id"
            :label="`${item.styleNo} / ${item.styleName} / ${item.color}`"
            :value="item.id"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="样衣编码" prop="sampleCode">
        <el-input v-model="formData.sampleCode" placeholder="字母/数字/下划线/短横线，最多 64 位" />
      </el-form-item>
      <el-form-item label="仓位编码" prop="locationCode">
        <el-input v-model="formData.locationCode" placeholder="如 A-01" />
      </el-form-item>
      <el-form-item label="备注" prop="remark">
        <el-input v-model="formData.remark" type="textarea" :rows="2" maxlength="512" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="formVisible = false">取消</el-button>
      <el-button type="primary" :loading="formSubmitting" @click="submitForm">保存</el-button>
    </template>
  </el-dialog>

  <!-- 流转操作 -->
  <el-dialog v-model="transitionVisible" :title="transitionTitle" width="520px">
    <el-form ref="transitionFormRef" :model="transitionForm" label-width="100px">
      <el-form-item label="样衣编码">
        <el-input :model-value="transitionForm.sampleCode" disabled />
      </el-form-item>
      <el-form-item label="仓位编码" prop="locationCode">
        <el-input
          v-model="transitionForm.locationCode"
          placeholder="空则保留当前仓位"
          clearable
        />
      </el-form-item>
      <el-form-item v-if="transitionForm.action === 'BORROW'" label="借用人" prop="borrower">
        <el-input v-model="transitionForm.borrower" placeholder="借出必填" />
      </el-form-item>
      <el-form-item
        v-if="transitionForm.action === 'BORROW'"
        label="预计归还"
        prop="borrowDueTime"
      >
        <el-date-picker
          v-model="transitionForm.borrowDueTime"
          type="datetime"
          value-format="x"
          placeholder="借出必填"
          class="!w-100%"
        />
      </el-form-item>
      <el-form-item
        :label="transitionForm.action === 'RETURN_BOARD' ? '退板原因' : '备注'"
        prop="remark"
      >
        <el-input
          v-model="transitionForm.remark"
          type="textarea"
          :rows="2"
          :placeholder="transitionForm.action === 'RETURN_BOARD' ? '退板必填' : '选填'"
        />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="transitionVisible = false">取消</el-button>
      <el-button type="primary" :loading="transitionSubmitting" @click="submitTransition">
        确认
      </el-button>
    </template>
  </el-dialog>

  <!-- 流转留痕 -->
  <el-dialog v-model="flowVisible" title="样衣流转留痕" width="900px">
    <el-table v-loading="flowLoading" :data="flowList" max-height="460">
      <el-table-column label="动作" align="center" width="90">
        <template #default="{ row }">
          {{ row.actionName || getSampleActionLabel(row.action) }}
        </template>
      </el-table-column>
      <el-table-column label="状态变化" align="center" width="150">
        <template #default="{ row }">
          {{ row.fromStatusName || '-' }} → {{ row.toStatusName || '-' }}
        </template>
      </el-table-column>
      <el-table-column label="仓位" align="center" prop="locationCode" width="100" />
      <el-table-column label="借用人" align="center" prop="borrower" width="100">
        <template #default="{ row }">{{ row.borrower || '-' }}</template>
      </el-table-column>
      <el-table-column label="预计归还" align="center" prop="borrowDueTime" width="170">
        <template #default="{ row }">{{ formatNullableDate(row.borrowDueTime) }}</template>
      </el-table-column>
      <el-table-column label="操作人" align="center" prop="operatorId" width="90" />
      <el-table-column label="操作时间" align="center" prop="createTime" width="170">
        <template #default="{ row }">{{ formatNullableDate(row.createTime) }}</template>
      </el-table-column>
      <el-table-column label="备注" align="center" prop="remark" min-width="160" show-overflow-tooltip />
    </el-table>
  </el-dialog>

  <!-- 退板规则 -->
  <el-dialog v-model="returnBoardVisible" title="退板规则" width="960px">
    <el-tabs v-model="returnBoardTab">
      <el-tab-pane label="日期阈值候选" name="date">
        <el-form :inline="true" class="mb-10px">
          <el-form-item label="天数阈值">
            <el-input-number v-model="returnBoardDays" :min="1" />
          </el-form-item>
          <el-form-item>
            <el-button type="primary" :loading="candidatesLoading" @click="loadCandidates">
              查询候选
            </el-button>
          </el-form-item>
        </el-form>
        <el-table v-loading="candidatesLoading" :data="candidates" max-height="360">
          <el-table-column label="样衣编码" align="center" prop="sampleCode" width="130" />
          <el-table-column label="款号" align="center" prop="styleNo" width="110" />
          <el-table-column label="颜色" align="center" prop="color" width="90" />
          <el-table-column label="状态" align="center" prop="status" width="90">
            <template #default="{ row }">
              {{ row.statusName || getSampleStatusLabel(row.status) }}
            </template>
          </el-table-column>
          <el-table-column label="仓位" align="center" prop="locationCode" width="100" />
          <el-table-column label="在库天数" align="center" prop="daysInStock" width="100" />
          <el-table-column label="原因" align="center" prop="reason" min-width="200" />
        </el-table>
      </el-tab-pane>
      <el-tab-pane label="销量 CSV 规则" name="sales">
        <el-form label-width="100px">
          <el-form-item label="销量阈值">
            <el-input-number v-model="salesThreshold" :min="0" />
          </el-form-item>
          <el-form-item label="CSV 内容">
            <el-input
              v-model="csvContent"
              type="textarea"
              :rows="5"
              placeholder="每行 styleNo,color,sales（首行可为表头）"
            />
          </el-form-item>
          <el-form-item>
            <el-button type="primary" :loading="salesPreviewLoading" @click="handleSalesPreview">
              预览判定
            </el-button>
            <span v-if="salesPreview" class="ml-10px text-gray-500">
              使用阈值 {{ salesPreview.salesThreshold }}
            </span>
          </el-form-item>
        </el-form>
        <el-table v-if="salesPreview" :data="salesPreview.rows" max-height="300">
          <el-table-column label="行号" align="center" prop="lineNo" width="70" />
          <el-table-column label="款号" align="center" prop="styleNo" width="110" />
          <el-table-column label="颜色" align="center" prop="color" width="90" />
          <el-table-column label="销量" align="center" prop="sales" width="90" />
          <el-table-column label="建议" align="center" prop="suggestion" width="120">
            <template #default="{ row }">
              <el-tag :type="row.suggestion === 'RETURN_BOARD' ? 'danger' : 'success'">
                {{ row.suggestion === 'RETURN_BOARD' ? '建议退板' : '建议保留' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="命中样衣编码" align="center" min-width="200">
            <template #default="{ row }">
              {{ row.matchedSampleCodes?.length ? row.matchedSampleCodes.join('、') : '-' }}
            </template>
          </el-table-column>
        </el-table>
      </el-tab-pane>
    </el-tabs>
  </el-dialog>
</template>

<script setup lang="ts">
import { formatNullableDate } from '@/utils/formatTime'
import * as SampleApi from '@/api/flymoo/sample'
import {
  SAMPLE_STATUS_OPTIONS,
  getSampleActionLabel,
  getSampleStatusLabel,
  getSampleStatusTag
} from '../constants'

defineOptions({ name: 'FlymooSample' })

const message = useMessage()

const loading = ref(true)
const total = ref(0)
const list = ref<SampleApi.SampleRespVO[]>([])
const queryParams = reactive<SampleApi.SamplePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  sampleCode: '',
  styleNo: '',
  color: '',
  status: undefined,
  locationCode: '',
  borrower: '',
  onlyOverdue: false
})
const queryFormRef = ref()

const getList = async () => {
  loading.value = true
  try {
    const data = await SampleApi.getSamplePage(queryParams)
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
  queryParams.onlyOverdue = false
  handleQuery()
}

const rowClassName = ({ row }: { row: SampleApi.SampleRespVO }) => (row.overdue ? 'overdue-row' : '')

const canBorrow = (status: number) => status === 10 || status === 40
const canShoot = (status: number) => status === 10 || status === 40
const canReturn = (status: number) => status === 30 || status === 20
const canShelve = (status: number) => status === 40
const canReturnBoard = (status: number) => status === 10 || status === 40

// ========== 新增/编辑 ==========
const formVisible = ref(false)
const formSubmitting = ref(false)
const formRef = ref()
const styleOptions = ref<SampleApi.SampleStyleOptionRespVO[]>([])
const formData = reactive<SampleApi.SampleSaveReqVO>({
  id: undefined,
  sampleCode: '',
  styleId: undefined,
  locationCode: '',
  remark: ''
})
const formRules = {
  styleId: [{ required: true, message: '请选择关联款式', trigger: 'change' }],
  sampleCode: [{ required: true, message: '请输入样衣编码', trigger: 'blur' }],
  locationCode: [{ required: true, message: '请输入仓位编码', trigger: 'blur' }]
}

const loadStyleOptions = async () => {
  styleOptions.value = await SampleApi.getSampleStyleOptions()
}

const findStyle = (styleId?: number) =>
  styleOptions.value.find((item) => item.id === styleId)

const openForm = async (row?: SampleApi.SampleRespVO) => {
  if (styleOptions.value.length === 0) {
    await loadStyleOptions()
  }
  if (row) {
    formData.id = row.id
    formData.sampleCode = row.sampleCode
    formData.styleId = row.styleId
    formData.locationCode = row.locationCode
    formData.remark = row.remark || ''
  } else {
    formData.id = undefined
    formData.sampleCode = ''
    formData.styleId = undefined
    formData.locationCode = ''
    formData.remark = ''
  }
  formVisible.value = true
}

const submitForm = async () => {
  await formRef.value?.validate()
  const style = findStyle(formData.styleId)
  formSubmitting.value = true
  try {
    await SampleApi.saveSample({
      ...formData,
      styleNo: style?.styleNo,
      color: style?.color
    })
    message.success('保存成功')
    formVisible.value = false
    await getList()
  } finally {
    formSubmitting.value = false
  }
}

// ========== 流转 ==========
const transitionVisible = ref(false)
const transitionSubmitting = ref(false)
const transitionForm = reactive<SampleApi.SampleTransitionReqVO>({
  sampleCode: '',
  action: '',
  locationCode: '',
  borrower: '',
  borrowDueTime: undefined,
  remark: ''
})
const transitionTitle = computed(() => getSampleActionLabel(transitionForm.action))

const openTransition = (row: SampleApi.SampleRespVO, action: string) => {
  transitionForm.sampleCode = row.sampleCode
  transitionForm.action = action
  transitionForm.locationCode = ''
  transitionForm.borrower = ''
  transitionForm.borrowDueTime = undefined
  transitionForm.remark = ''
  transitionVisible.value = true
}

const submitTransition = async () => {
  if (transitionForm.action === 'BORROW') {
    if (!transitionForm.borrower?.trim()) {
      message.warning('请填写借用人')
      return
    }
    if (!transitionForm.borrowDueTime) {
      message.warning('请选择预计归还时间')
      return
    }
  }
  if (transitionForm.action === 'RETURN_BOARD' && !transitionForm.remark?.trim()) {
    message.warning('请填写退板原因')
    return
  }
  transitionSubmitting.value = true
  try {
    await SampleApi.transitionSample({ ...transitionForm })
    message.success('操作成功')
    transitionVisible.value = false
    await getList()
  } finally {
    transitionSubmitting.value = false
  }
}

// ========== 留痕 ==========
const flowVisible = ref(false)
const flowLoading = ref(false)
const flowList = ref<SampleApi.SampleFlowRespVO[]>([])

const openFlow = async (row: SampleApi.SampleRespVO) => {
  flowVisible.value = true
  flowLoading.value = true
  try {
    flowList.value = await SampleApi.getSampleFlowList(row.id)
  } finally {
    flowLoading.value = false
  }
}

// ========== 退板规则 ==========
const returnBoardVisible = ref(false)
const returnBoardTab = ref('date')
const returnBoardDays = ref<number>(30)
const candidatesLoading = ref(false)
const candidates = ref<SampleApi.SampleReturnBoardCandidateRespVO[]>([])
const salesThreshold = ref<number>(50)
const csvContent = ref('')
const salesPreviewLoading = ref(false)
const salesPreview = ref<SampleApi.SampleSalesPreviewRespVO>()

const openReturnBoard = () => {
  returnBoardVisible.value = true
}

const loadCandidates = async () => {
  candidatesLoading.value = true
  try {
    candidates.value = await SampleApi.getReturnBoardCandidates(returnBoardDays.value)
  } finally {
    candidatesLoading.value = false
  }
}

const handleSalesPreview = async () => {
  if (!csvContent.value.trim()) {
    message.warning('请输入 CSV 内容')
    return
  }
  salesPreviewLoading.value = true
  try {
    salesPreview.value = await SampleApi.previewSalesRule({
      csvContent: csvContent.value,
      salesThreshold: salesThreshold.value
    })
  } finally {
    salesPreviewLoading.value = false
  }
}

onMounted(getList)
</script>

<style scoped>
:deep(.el-table .overdue-row) {
  --el-table-tr-bg-color: var(--el-color-danger-light-9);
}
</style>

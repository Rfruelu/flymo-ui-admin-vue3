<template>
  <ContentWrap>
    <el-form
      ref="queryFormRef"
      class="-mb-15px"
      :model="queryParams"
      :inline="true"
      label-width="80px"
    >
      <el-form-item label="业务单号" prop="businessKey">
        <el-input
          v-model="queryParams.businessKey"
          placeholder="请输入业务单号"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item label="开发年份" prop="developYear">
        <el-input
          v-model="queryParams.developYear"
          placeholder="请输入开发年份"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item label="状态" prop="status">
        <el-select v-model="queryParams.status" placeholder="请选择状态" clearable class="!w-240px">
          <el-option
            v-for="item in PROCESS_STATUS_OPTIONS"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" />搜索</el-button>
        <el-button @click="resetQuery"><Icon icon="ep:refresh" class="mr-5px" />重置</el-button>
        <el-button type="primary" plain @click="openForm">
          <Icon icon="ep:plus" class="mr-5px" />新建上新
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <ContentWrap>
    <el-table v-loading="loading" :data="list">
      <el-table-column label="业务单号" align="center" prop="businessKey" min-width="140" />
      <el-table-column label="开发年份" align="center" prop="developYear" width="100" />
      <el-table-column label="季节" align="center" prop="season" width="80" />
      <el-table-column label="主推平台" align="center" prop="mainPlatform" width="120" />
      <el-table-column label="重点款" align="center" prop="keyStyle" width="90">
        <template #default="scope">
          <el-tag :type="scope.row.keyStyle ? 'danger' : 'info'">
            {{ scope.row.keyStyle ? '是' : '否' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="状态" align="center" prop="status" width="100">
        <template #default="scope">
          <el-tag :type="getProcessStatusTag(scope.row.status)">
            {{ getProcessStatusLabel(scope.row.status) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column
        label="创建时间"
        align="center"
        prop="createTime"
        width="180"
        :formatter="dateFormatter"
      />
    </el-table>
    <Pagination
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      :total="total"
      @pagination="getList"
    />
  </ContentWrap>

  <ProcessForm ref="formRef" @success="getList" />
</template>

<script setup lang="ts">
import { dateFormatter } from '@/utils/formatTime'
import * as LaunchProcessApi from '@/api/flymoo/launchProcess'
import {
  PROCESS_STATUS_OPTIONS,
  getProcessStatusLabel,
  getProcessStatusTag
} from '../constants'
import ProcessForm from './ProcessForm.vue'

defineOptions({ name: 'FlymooLaunchProcess' })

const route = useRoute()
// 台账「查看流程」通过 ?businessKey=XXX 跳入时预设业务单号筛选
const presetBusinessKey = computed(() => {
  const key = route.query.businessKey
  return typeof key === 'string' ? key : ''
})

const loading = ref(true)
const total = ref(0)
const list = ref<LaunchProcessApi.LaunchProcessRespVO[]>([])
const queryParams = reactive<LaunchProcessApi.LaunchProcessPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  businessKey: presetBusinessKey.value,
  developYear: '',
  status: undefined
})
const queryFormRef = ref()

const getList = async () => {
  loading.value = true
  try {
    const data = await LaunchProcessApi.getLaunchProcessPage(queryParams)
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
  queryFormRef.value.resetFields()
  queryParams.businessKey = presetBusinessKey.value
  handleQuery()
}

const formRef = ref()
const openForm = () => {
  formRef.value.open()
}

watch(
  () => route.query.businessKey,
  () => {
    const next = presetBusinessKey.value
    if (queryParams.businessKey !== next) {
      queryParams.businessKey = next
      handleQuery()
    }
  }
)

onMounted(getList)
</script>
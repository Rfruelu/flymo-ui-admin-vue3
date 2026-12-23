<template>
  <ContentWrap title="AI 图片生成">
    <el-form label-width="90px">
      <el-form-item label="生成模型" required>
        <el-select
          v-model="form.modelId"
          placeholder="请选择图片模型"
          class="!w-320px"
          :loading="modelLoading"
        >
          <el-option
            v-for="item in models"
            :key="item.id"
            :label="`${item.name}（${item.model}）`"
            :value="item.id"
          />
        </el-select>
      </el-form-item>
      <el-form-item v-if="isImageEdit" label="编辑功能" required>
        <el-select
          v-model="form.function"
          placeholder="请选择图像编辑功能"
          class="!w-320px"
          :loading="capabilityLoading"
        >
          <el-option
            v-for="item in editFunctions"
            :key="item"
            :label="editFunctionLabel(item)"
            :value="item"
          />
        </el-select>
        <div v-if="capabilityLoading" class="ml-8px text-12px text-gray-400">加载能力矩阵…</div>
      </el-form-item>
      <el-form-item v-if="!isImageEdit" label="尺寸档位" required>
        <el-select v-model="form.sizeTier" class="!w-220px" :loading="capabilityLoading">
          <el-option
            v-for="item in sizeTiers"
            :key="item.tier"
            :label="sizeTierLabel(item)"
            :value="item.tier"
            :disabled="!item.available"
          >
            <el-tooltip
              v-if="!item.available"
              content="超分未开启或不可用，请改用 2K"
              placement="right"
            >
              <span>{{ sizeTierLabel(item) }}</span>
            </el-tooltip>
            <span v-else>{{ sizeTierLabel(item) }}</span>
          </el-option>
        </el-select>
      </el-form-item>
      <el-form-item v-if="!isImageEdit" label="比例" required>
        <el-select v-model="form.ratio" class="!w-160px">
          <el-option v-for="item in ratioOptions" :key="item" :label="item" :value="item" />
        </el-select>
      </el-form-item>
      <el-form-item v-if="!isImageEdit" label="数量" required>
        <div>
          <el-input-number v-model="form.count" :min="1" :max="maxCount" />
          <div v-if="showUpscaleTimeHint" class="mt-5px text-12px text-gray-400">
            {{ form.sizeTier }} 超分逐张串行，数量越多耗时越长（单张≤4分钟）
          </div>
        </div>
      </el-form-item>
      <el-form-item v-if="isImageEdit" label="数量">
        <el-input-number v-model="form.n" :min="1" :max="editMaxN" />
        <span class="ml-8px text-12px text-gray-400">矩阵已核实范围 1 ~ {{ editMaxN }}</span>
      </el-form-item>
      <el-form-item v-if="negativePromptEnabled" label="负面词">
        <el-input
          v-model="form.negativePrompt"
          type="textarea"
          :rows="2"
          maxlength="500"
          show-word-limit
          placeholder="可选，矩阵已核实支持的反向提示词（≤500 字符）"
          class="!w-420px"
        />
      </el-form-item>
      <el-form-item v-if="seedEnabled" label="随机种子">
        <el-input-number
          v-model="form.seed"
          :min="0"
          :max="2147483647"
          :controls="false"
          placeholder="可选，留空随机"
        />
        <span class="ml-8px text-12px text-gray-400">范围 0 ~ 2147483647</span>
      </el-form-item>
      <el-form-item label="提示词" required>
        <div class="w-full">
          <div class="mb-8px flex items-center gap-8px">
            <el-radio-group v-model="promptSource">
              <el-radio-button value="library">选用提示词</el-radio-button>
              <el-radio-button value="manual">手填</el-radio-button>
            </el-radio-group>
            <el-button
              size="small"
              v-hasPermi="['flymoo:ai-generation:create']"
              @click="promptAssistVisible = true"
            >
              <Icon icon="ep:magic-stick" class="mr-5px" />AI 辅助扩写
            </el-button>
          </div>
          <el-select
            v-if="promptSource === 'library'"
            v-model="form.promptId"
            placeholder="请选择提示词模板版本"
            class="!w-420px"
            filterable
          >
            <el-option
              v-for="item in prompts"
              :key="item.id"
              :label="promptOptionLabel(item)"
              :value="item.id!"
            />
          </el-select>
          <el-input
            v-else
            v-model="form.prompt"
            type="textarea"
            :rows="3"
            :maxlength="isImageEdit ? 800 : 500"
            show-word-limit
            placeholder="请输入用户提示词"
            class="!w-420px"
          />
          <div v-if="promptSource === 'library' && selectedPrompt" class="mt-5px w-480px">
            <div class="text-12px text-gray-400">
              <el-tag size="small" class="mr-5px">
                {{ selectedPrompt.templateCode || `TPL${selectedPrompt.id}` }} v{{ selectedPrompt.version ?? 1 }}
              </el-tag>
              {{ selectedPrompt.userPrompt || selectedPrompt.systemPrompt || '（无提示词内容）' }}
            </div>
            <div v-if="selectedPrompt.negativePrompt" class="mt-2px text-12px text-gray-400">
              负面词：{{ selectedPrompt.negativePrompt }}
            </div>
            <div v-if="selectedPrompt.variables?.length" class="mt-8px flex flex-col gap-6px">
              <div v-for="v in selectedPrompt.variables" :key="v.name" class="flex items-center gap-8px">
                <span class="w-100px shrink-0 text-right text-13px">
                  <span v-if="v.required" class="text-red-500">*</span>{{ v.label || v.name }}
                </span>
                <el-input
                  v-model="form.promptVariables[v.name]"
                  :placeholder="
                    requirementVariables[v.name]
                      ? `需求单：${requirementVariables[v.name]}`
                      : v.defaultValue
                        ? `默认：${v.defaultValue}`
                        : v.required
                          ? '必填'
                          : '选填'
                  "
                />
              </div>
            </div>
          </div>
        </div>
      </el-form-item>
      <el-form-item label="批量矩阵">
        <AiGenerationMatrixEditor v-model="matrixConfig" :ratio-options="ratioOptions" />
      </el-form-item>
      <template v-if="isImageEdit">
        <el-form-item label="原图 URL">
          <el-input
            v-model="form.baseImageUrl"
            placeholder="可留空：自动使用参考素材第 1 张"
            class="!w-480px"
          />
        </el-form-item>
        <el-form-item v-if="maskRequired" label="蒙版 URL">
          <el-input
            v-model="form.maskImageUrl"
            placeholder="可留空：自动使用参考素材第 2 张（白色=编辑/黑色=不变）"
            class="!w-480px"
          />
        </el-form-item>
        <el-form-item v-if="showStrength" label="重绘强度">
          <el-input-number v-model="form.strength" :min="0" :max="1" :step="0.05" :precision="2" />
          <span class="ml-8px text-12px text-gray-400">范围 0.0 ~ 1.0（仅 stylization_all / description_edit）</span>
        </el-form-item>
        <template v-if="showExpand">
          <el-form-item label="顶部扩图">
            <el-input-number v-model="form.topScale" :min="1" :max="2" :step="0.05" :precision="2" />
          </el-form-item>
          <el-form-item label="底部扩图">
            <el-input-number v-model="form.bottomScale" :min="1" :max="2" :step="0.05" :precision="2" />
          </el-form-item>
          <el-form-item label="左侧扩图">
            <el-input-number v-model="form.leftScale" :min="1" :max="2" :step="0.05" :precision="2" />
          </el-form-item>
          <el-form-item label="右侧扩图">
            <el-input-number v-model="form.rightScale" :min="1" :max="2" :step="0.05" :precision="2" />
          </el-form-item>
        </template>
        <el-form-item v-if="showUpscaleFactor" label="超分倍数">
          <el-input-number v-model="form.upscaleFactor" :min="1" :max="4" />
          <span class="ml-8px text-12px text-gray-400">范围 1 ~ 4（仅 super_resolution）</span>
        </el-form-item>
        <el-form-item v-if="showIsSketch" label="涂鸦模式">
          <el-switch v-model="form.isSketch" />
          <span class="ml-8px text-12px text-gray-400">仅 doodle 可用</span>
        </el-form-item>
      </template>
      <el-form-item label="参考素材">
        <div class="w-full">
          <div class="flex flex-wrap items-center gap-5px">
            <el-tag
              v-for="(id, index) in refMaterialIds"
              :key="id"
              closable
              @close="removeRefMaterial(id)"
            >
              <template v-if="isImageEdit">
                {{ editRefLabel(index) }}·
              </template>
              {{ refMaterialLabel(id) }}
            </el-tag>
            <el-button size="small" @click="openPicker">
              <Icon icon="ep:picture" class="mr-5px" />选择素材
            </el-button>
          </div>
          <div v-if="isImageEdit" class="mt-5px text-12px text-gray-400">
            从 006 素材库选择图片：第 1 张为原图；description_edit_with_mask 时第 2 张为蒙版（最多 2 张）
          </div>
          <div v-else class="mt-5px text-12px text-gray-400">
            从 006 素材库选择图片作为参考图（万相文生图无参考图协议输入，参考素材仅写入快照）
          </div>
        </div>
      </el-form-item>
      <el-form-item>
        <el-button
          type="primary"
          :loading="creating"
          v-hasPermi="['flymoo:ai-generation:create']"
          @click="handleGenerate"
        >
          <Icon icon="ep:magic-stick" class="mr-5px" />预览生成计划
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <ContentWrap v-if="currentPlan" title="生成计划" class="mt-12px">
    <AiGenerationPlanPanel
      :plan="currentPlan"
      mode="execution"
      @update:plan="currentPlan = $event"
      @changed="handlePlanChanged"
      @view-task="loadTask"
      @snapshot="openSnapshot"
    />
  </ContentWrap>

  <ContentWrap v-if="currentTask" title="生成结果" class="mt-12px">
    <div class="mb-10px flex flex-wrap items-center gap-10px">
      <el-tag :type="getAiGenStatusTag(currentTask.status)">
        {{ getAiGenStatusLabel(currentTask.status) }}
      </el-tag>
      <span class="text-13px text-gray-500">任务 #{{ currentTask.id }}</span>
      <el-text v-if="polling" type="info" size="small">每 3 秒自动刷新…</el-text>
      <div class="flex-1"></div>
      <el-button size="small" @click="openSnapshot(currentTask.id)">
        <Icon icon="ep:document" class="mr-5px" />查看快照
      </el-button>
      <el-button
        v-if="
          currentTask.status === AI_GEN_STATUS_FAILED ||
          currentTask.status === AI_GEN_STATUS_OUTCOME_UNKNOWN
        "
        :type="currentTask.status === AI_GEN_STATUS_OUTCOME_UNKNOWN ? 'danger' : 'primary'"
        size="small"
        v-hasPermi="['flymoo:ai-generation:update']"
        @click="handleRetry"
      >
        <Icon icon="ep:refresh-right" class="mr-5px" />
        {{ currentTask.status === AI_GEN_STATUS_OUTCOME_UNKNOWN ? '确认重试' : '重 试' }}
      </el-button>
      <el-button
        v-if="
          currentTask.status === AI_GEN_STATUS_PENDING ||
          currentTask.status === AI_GEN_STATUS_RUNNING
        "
        size="small"
        v-hasPermi="['flymoo:ai-generation:cancel']"
        @click="handleCancel"
      >
        取 消
      </el-button>
      <el-button
        v-if="currentTask.status === AI_GEN_STATUS_SUCCEEDED"
        type="warning"
        size="small"
        plain
        v-hasPermi="['flymoo:material:create']"
        @click="openRefineUpload"
      >
        <Icon icon="ep:upload" class="mr-5px" />上传精修图替代
      </el-button>
    </div>

    <el-alert
      v-if="currentTask.status === AI_GEN_STATUS_FAILED"
      type="error"
      :closable="false"
      show-icon
      :title="currentTask.errorMsg || '生成失败'"
      class="mb-10px"
    />
    <el-alert
      v-else-if="currentTask.status === AI_GEN_STATUS_OUTCOME_UNKNOWN"
      type="warning"
      :closable="false"
      show-icon
      title="付费调用结果未知：可能已产生费用，系统不会自动重试"
      :description="currentTask.errorMsg || '请核对调用快照与账单后，确认可能重复计费并填写原因方可人工重试。'"
      class="mb-10px"
    />
    <el-alert
      v-else-if="currentTask.status === AI_GEN_STATUS_CANCELED"
      type="info"
      :closable="false"
      show-icon
      title="任务已取消"
      class="mb-10px"
    />
    <el-alert
      v-else-if="currentTask.status === AI_GEN_STATUS_PENDING"
      type="info"
      :closable="false"
      show-icon
      title="任务排队中，等待后台线程池执行…"
      class="mb-10px"
    />
    <el-alert
      v-else-if="currentTask.status === AI_GEN_STATUS_RUNNING"
      type="info"
      :closable="false"
      show-icon
      title="图片生成中，请稍候…"
      class="mb-10px"
    />
    <el-alert
      v-if="isUpscaleFailed"
      type="warning"
      :closable="false"
      show-icon
      title="超分失败：可点击重试，或改用 2K 档位重新生成"
      class="mb-10px"
    />

    <template v-if="currentTask.status === AI_GEN_STATUS_SUCCEEDED">
      <div v-loading="candidateLoading">
        <div v-if="candidates.length > 0">
          <div class="mb-10px flex flex-wrap items-center gap-8px">
            <el-tag v-if="selectedCandidate" type="success">
              已选用候选 #{{ selectedCandidate.id }}
            </el-tag>
            <el-text v-else type="warning" size="small">
              尚未选用候选图：需先选用一张候选，节点才能审核通过并继续推进。
            </el-text>
            <div class="flex-1"></div>
            <el-button
              size="small"
              :loading="writebackBusy"
              :disabled="!selectedCandidate"
              v-hasPermi="['flymoo:ai-generation:update']"
              @click="handleWriteBackSelected"
            >
              <Icon icon="ep:refresh-right" class="mr-5px" />重新回写节点输出
            </el-button>
          </div>

          <div class="flex flex-wrap gap-12px">
            <div
              v-for="item in candidates"
              :key="item.id"
              class="w-220px rounded border p-8px"
              :class="
                item.selectStatus === AI_CANDIDATE_STATUS_SELECTED
                  ? 'border-2 border-green-500 bg-green-50'
                  : 'border-gray-200'
              "
              :style="
                item.selectStatus === AI_CANDIDATE_STATUS_DISCARDED ? 'opacity: 0.55' : ''
              "
            >
              <div class="relative">
                <el-image
                  v-if="item.fileUrl"
                  :src="item.fileUrl"
                  :preview-src-list="[item.fileUrl]"
                  preview-teleported
                  fit="cover"
                  class="h-200px w-full rounded"
                />
                <div
                  v-else
                  class="flex h-200px w-full items-center justify-center rounded bg-gray-100 text-12px text-gray-400"
                >
                  图片不存在
                </div>
                <div class="absolute left-4px top-4px flex gap-4px">
                  <el-tag size="small" :type="getAiCandidateSourceTag(item.sourceType)">
                    {{ getAiCandidateSourceLabel(item.sourceType) }}
                  </el-tag>
                  <el-tag size="small" :type="getAiCandidateStatusTag(item.selectStatus)">
                    {{ getAiCandidateStatusLabel(item.selectStatus) }}
                  </el-tag>
                </div>
              </div>

              <div class="mt-6px truncate text-12px" :title="item.name || item.fileUrl">
                候选 #{{ item.id }} · {{ item.name || '未命名' }}
              </div>
              <div class="mt-2px text-11px text-gray-400">
                {{ item.resolution || '未知分辨率' }} · 素材 #{{ item.materialId }}
              </div>

              <div class="mt-6px rounded bg-gray-50 p-6px text-11px leading-4 text-gray-500">
                <div>来源链：原始素材 {{ formatCandidateIds(item.originalMaterialIds) }}</div>
                <div v-if="item.generatedMaterialId">
                  生成结果：素材 #{{ item.generatedMaterialId }}
                </div>
                <div v-if="item.refinedMaterialId">
                  精修结果：素材 #{{ item.refinedMaterialId }}
                </div>
                <div v-if="item.parentCandidateId">父候选：#{{ item.parentCandidateId }}</div>
              </div>

              <div class="mt-8px flex flex-wrap gap-6px">
                <el-button
                  size="small"
                  type="primary"
                  :loading="candidateBusyId === item.id"
                  :disabled="
                    item.selectStatus !== AI_CANDIDATE_STATUS_CANDIDATE || candidateBusyId !== null
                  "
                  v-hasPermi="['flymoo:ai-generation:update']"
                  @click="handleSelectCandidate(item)"
                >
                  选用
                </el-button>
                <el-button
                  size="small"
                  type="danger"
                  plain
                  :loading="candidateBusyId === item.id"
                  :disabled="
                    item.selectStatus !== AI_CANDIDATE_STATUS_CANDIDATE || candidateBusyId !== null
                  "
                  v-hasPermi="['flymoo:ai-generation:update']"
                  @click="handleDiscardCandidate(item)"
                >
                  弃用
                </el-button>
              </div>

              <div class="mt-8px border-t border-t-gray-200 pt-6px">
                <div class="flex items-center gap-6px">
                  <span class="text-11px text-gray-500">评分</span>
                  <el-rate
                    v-model="candidateNotes[item.id].rating"
                    size="small"
                    @change="persistCandidateNotes"
                  />
                </div>
                <el-input
                  v-model="candidateNotes[item.id].remark"
                  class="mt-4px"
                  type="textarea"
                  :rows="2"
                  maxlength="200"
                  placeholder="评分备注（仅本地记录）"
                  @change="persistCandidateNotes"
                />
              </div>
            </div>
          </div>

          <div
            v-if="selectedCandidate"
            class="mt-12px rounded border border-green-300 bg-green-50 p-10px"
          >
            <div class="mb-6px flex flex-wrap items-center gap-8px">
              <el-tag type="success" size="small">已选用结果来源链</el-tag>
              <span class="text-12px text-gray-500">
                候选 #{{ selectedCandidate.id }} →
                {{ getAiCandidateSourceLabel(selectedCandidate.sourceType) }}输出
              </span>
            </div>
            <div class="flex flex-wrap items-start gap-16px text-12px">
              <div>
                <div class="mb-4px text-gray-500">原始参考</div>
                <div class="max-w-180px break-all">
                  {{ formatCandidateIds(selectedCandidate.originalMaterialIds) }}
                </div>
              </div>
              <div v-if="selectedCandidate.generatedUrl">
                <div class="mb-4px text-gray-500">
                  生成结果（素材 #{{ selectedCandidate.generatedMaterialId }}）
                </div>
                <el-image
                  :src="selectedCandidate.generatedUrl"
                  :preview-src-list="[selectedCandidate.generatedUrl]"
                  preview-teleported
                  fit="cover"
                  class="h-88px w-88px rounded"
                />
              </div>
              <div v-if="selectedCandidate.refinedMaterialId || selectedCandidate.refinedUrl">
                <div class="mb-4px text-gray-500">
                  精修结果（素材 #{{ selectedCandidate.refinedMaterialId }}）
                </div>
                <el-image
                  v-if="selectedCandidate.refinedUrl"
                  :src="selectedCandidate.refinedUrl"
                  :preview-src-list="[selectedCandidate.refinedUrl]"
                  preview-teleported
                  fit="cover"
                  class="h-88px w-88px rounded"
                />
              </div>
              <div>
                <div class="mb-4px text-gray-500">节点输出选用图</div>
                <el-image
                  v-if="selectedCandidate.fileUrl"
                  :src="selectedCandidate.fileUrl"
                  :preview-src-list="[selectedCandidate.fileUrl]"
                  preview-teleported
                  fit="cover"
                  class="h-88px w-88px rounded"
                />
              </div>
            </div>
          </div>
        </div>

        <template v-else-if="!candidateLoading">
          <el-alert
            type="info"
            :closable="false"
            show-icon
            title="该任务暂无候选记录（历史任务或仍在生成中），以下展示任务结果素材。"
            class="mb-10px"
          />
          <div class="flex flex-wrap gap-10px">
            <div v-for="item in resultItems" :key="item.id" class="w-160px">
              <el-image
                v-if="item.url"
                :src="item.url"
                :preview-src-list="[item.url]"
                preview-teleported
                fit="cover"
                class="h-160px w-160px"
              />
              <div
                v-else
                class="flex h-160px w-160px items-center justify-center bg-gray-100 text-12px text-gray-400"
              >
                素材不存在
              </div>
              <div class="mt-5px truncate text-12px">
                {{ item.name || `素材#${item.id}` }}
              </div>
            </div>
            <el-empty v-if="resultItems.length === 0" description="暂无结果素材" :image-size="60" />
          </div>
        </template>
      </div>
    </template>

    <div class="mt-10px text-12px text-gray-400">
      参数：{{ currentTask.params?.sizeTier }} / {{ currentTask.params?.ratio }} /
      {{ currentTask.params?.count }} 张 · 创建时间：{{ formatDate(currentTask.createTime) }}
    </div>
  </ContentWrap>

  <Dialog v-model="pickerVisible" title="选择参考素材" width="820">
    <el-form :inline="true" class="-mb-15px">
      <el-form-item label="分类">
        <el-select
          v-model="pickerQuery.categoryId"
          placeholder="全部分类"
          clearable
          class="!w-180px"
          @change="handlePickerQuery"
        >
          <el-option
            v-for="item in categories"
            :key="item.id"
            :label="item.name"
            :value="item.id"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="名称">
        <el-input
          v-model="pickerQuery.name"
          placeholder="请输入名称"
          clearable
          class="!w-180px"
          @keyup.enter="handlePickerQuery"
        />
      </el-form-item>
      <el-form-item>
        <el-button @click="handlePickerQuery"><Icon icon="ep:search" class="mr-5px" />搜索</el-button>
      </el-form-item>
    </el-form>
    <div v-loading="pickerLoading" class="mt-15px">
      <el-row :gutter="12">
        <el-col v-for="item in pickerList" :key="item.id" :span="6" class="mb-12px">
          <div
            class="cursor-pointer rounded-4px border-2px border-solid p-5px"
            :class="isPickerSelected(item.id) ? 'border-blue-500' : 'border-transparent'"
            @click="togglePicker(item.id)"
          >
            <div class="relative">
              <el-image :src="item.fileUrl" fit="cover" class="h-120px w-full" />
              <div
                v-if="isPickerSelected(item.id)"
                class="absolute right-2px top-2px rounded-full bg-blue-500 p-2px text-white"
              >
                <Icon icon="ep:check" :size="12" />
              </div>
            </div>
            <div class="mt-5px truncate text-12px">{{ item.name }}</div>
          </div>
        </el-col>
      </el-row>
      <el-empty v-if="!pickerLoading && pickerList.length === 0" description="暂无素材" :image-size="60" />
      <Pagination
        v-model:page="pickerQuery.pageNo"
        v-model:limit="pickerQuery.pageSize"
        :total="pickerTotal"
        @pagination="loadPickerList"
      />
    </div>
    <template #footer>
      <span class="mr-10px text-13px text-gray-500">已选 {{ pickerSelected.length }} 张</span>
      <el-button @click="pickerVisible = false">取 消</el-button>
      <el-button type="primary" @click="confirmPicker">确 定</el-button>
    </template>
  </Dialog>

  <MaterialUploadForm
    ref="uploadFormRef"
    :categories="categories"
    @success="handleRefineUploaded"
  />

  <Dialog v-model="planDialogVisible" title="确认生成计划" width="920" destroy-on-close>
    <AiGenerationPlanPanel
      v-if="previewPlan"
      :plan="previewPlan"
      mode="approval"
      @update:plan="previewPlan = $event"
      @approved="handlePlanApproved"
      @canceled="handlePlanCanceled"
    />
    <template #footer>
      <el-button @click="planDialogVisible = false">关 闭</el-button>
    </template>
  </Dialog>

  <AiRetryConfirmDialog
    v-model="retryDialogVisible"
    mode="unknown"
    :loading="retrying"
    @confirm="handleRetryConfirm"
  />

  <AiGenerationCallDrawer v-model="snapshotVisible" :task-id="snapshotTaskId" />

  <PromptAssistDialog
    v-model="promptAssistVisible"
    :original-prompt="currentPromptText"
    @apply="handleAssistApply"
  />
</template>

<script setup lang="ts">
import * as AiGenerationApi from '@/api/flymoo/aiGeneration'
import * as MaterialApi from '@/api/flymoo/material'
import * as MaterialCategoryApi from '@/api/flymoo/materialCategory'
import * as PromptApi from '@/api/flymoo/prompt'
import { getRequirementVariables } from '@/api/flymoo/launchTask'
import { ModelApi } from '@/api/ai/model/model'
import { AiModelTypeEnum } from '@/utils/aiConstants'
import { CommonStatusEnum } from '@/utils/constants'
import { generateUUID } from '@/utils'
import { ElMessageBox } from 'element-plus'
import PromptAssistDialog from './PromptAssistDialog.vue'
import { formatDate } from '@/utils/formatTime'
import MaterialUploadForm from '../material/MaterialUploadForm.vue'
import { MATERIAL_TYPE_IMAGE } from '../material/constants'
import AiGenerationPlanPanel from './AiGenerationPlanPanel.vue'
import AiGenerationMatrixEditor from './AiGenerationMatrixEditor.vue'
import AiRetryConfirmDialog from './AiRetryConfirmDialog.vue'
import AiGenerationCallDrawer from './AiGenerationCallDrawer.vue'
import {
  AI_CANDIDATE_STATUS_CANDIDATE,
  AI_CANDIDATE_STATUS_DISCARDED,
  AI_CANDIDATE_STATUS_SELECTED,
  AI_GEN_MAX_COUNT,
  AI_GEN_POLL_INTERVAL_MS,
  AI_GEN_RATIO_OPTIONS,
  AI_GEN_STATUS_CANCELED,
  AI_GEN_STATUS_FAILED,
  AI_GEN_STATUS_OUTCOME_UNKNOWN,
  AI_GEN_STATUS_PENDING,
  AI_GEN_STATUS_RUNNING,
  AI_GEN_STATUS_SUCCEEDED,
  AI_GEN_TYPE_IMAGE,
  getAiCandidateSourceLabel,
  getAiCandidateSourceTag,
  getAiCandidateStatusLabel,
  getAiCandidateStatusTag,
  getAiGenStatusLabel,
  getAiGenStatusTag,
  isAiGenTerminalStatus,
  normalizeAiGenerationMatrix
} from './constants'

defineOptions({ name: 'FlymooAiGenerationPanel' })

const props = withDefaults(
  defineProps<{
    processId: number
    nodeCode: string
    styleId?: number
  }>(),
  { styleId: 0 }
)
const emit = defineEmits<{ created: [taskId: number]; changed: [] }>()

const message = useMessage()

interface AiModelSimpleVO {
  id: number
  name: string
  model: string
  platform: string
}

interface GalleryItem {
  id: number
  url?: string
  name?: string
}

interface CandidateNote {
  rating: number
  remark: string
}

const modelLoading = ref(false)
const models = ref<AiModelSimpleVO[]>([])
const prompts = ref<PromptApi.PromptVO[]>([])
const categories = ref<MaterialCategoryApi.MaterialCategoryRespVO[]>([])
const requirementVariables = ref<Record<string, string>>({})

const form = reactive({
  modelId: undefined as number | undefined,
  sizeTier: '1K',
  ratio: '1:1',
  count: 1,
  function: undefined as string | undefined,
  n: 1,
  negativePrompt: '',
  seed: undefined as number | undefined,
  baseImageUrl: '',
  maskImageUrl: '',
  strength: undefined as number | undefined,
  topScale: undefined as number | undefined,
  bottomScale: undefined as number | undefined,
  leftScale: undefined as number | undefined,
  rightScale: undefined as number | undefined,
  upscaleFactor: undefined as number | undefined,
  isSketch: false,
  promptId: undefined as number | undefined,
  prompt: '',
  promptVariables: {} as Record<string, string>
})
const promptSource = ref<'library' | 'manual'>('library')
const matrixConfig = ref<AiGenerationApi.AiGenerationPlanMatrixVO>()
const promptAssistVisible = ref(false)
const selectedPrompt = computed(() => prompts.value.find((item) => item.id === form.promptId))
const currentPromptText = computed(() =>
  promptSource.value === 'manual'
    ? form.prompt.trim()
    : selectedPrompt.value?.userPrompt || selectedPrompt.value?.systemPrompt || ''
)
const handleAssistApply = async (prompt: string) => {
  const existing = form.prompt.trim()
  if (existing && existing !== prompt) {
    try {
      await ElMessageBox.confirm(
        '当前手填提示词已有内容，是否用 AI 扩写建议覆盖？覆盖后仍可继续手动编辑。',
        '覆盖确认',
        { type: 'warning', confirmButtonText: '覆盖', cancelButtonText: '取消' }
      )
    } catch {
      return
    }
  }
  form.prompt = prompt
  promptSource.value = 'manual'
  message.success('已填入 AI 扩写建议，请确认后再提交生成')
}
const promptOptionLabel = (item: PromptApi.PromptVO) =>
  `${item.name}（${item.templateCode || `TPL${item.id}`} v${item.version ?? 1}）`
const applyRequirementDefaults = (keepExisting = false) => {
  const next: Record<string, string> = keepExisting ? { ...form.promptVariables } : {}
  for (const v of selectedPrompt.value?.variables ?? []) {
    if (next[v.name]?.trim()) continue
    const fromRequirement = requirementVariables.value[v.name]?.trim()
    if (fromRequirement) next[v.name] = fromRequirement
  }
  form.promptVariables = next
}
watch(
  () => form.promptId,
  () => {
    form.promptVariables = {}
    applyRequirementDefaults()
  }
)
watch(requirementVariables, () => applyRequirementDefaults(true))
const missingRequiredVariables = () =>
  (selectedPrompt.value?.variables ?? [])
    .filter(
      (v) =>
        v.required &&
        !form.promptVariables[v.name]?.trim() &&
        !v.defaultValue?.trim()
    )
    .map((v) => v.label || v.name)
const buildPromptVariables = () => {
  const out: Record<string, string> = {}
  for (const v of selectedPrompt.value?.variables ?? []) {
    const value = form.promptVariables[v.name]?.trim()
    if (value) out[v.name] = value
  }
  return Object.keys(out).length > 0 ? out : undefined
}

const capability = ref<AiGenerationApi.AiGenerationCapabilityVO>()
const capabilityLoading = ref(false)
const capabilityKind = computed(() => capability.value?.capabilityKind)
const isImageEdit = computed(() => capabilityKind.value === 'IMAGE_EDIT')
const editFunctions = computed(() => capability.value?.functions ?? [])
const negativePromptEnabled = computed(() => !!capability.value?.negativePromptEnabled)
const seedEnabled = computed(() => !!capability.value?.seedEnabled)
const editMaxN = computed(() => Math.min(capability.value?.maxCount ?? 4, 4))
const maskRequired = computed(
  () => isImageEdit.value && form.function === 'description_edit_with_mask'
)
const showStrength = computed(
  () =>
    isImageEdit.value &&
    ['stylization_all', 'description_edit'].includes(form.function ?? '')
)
const showExpand = computed(() => isImageEdit.value && form.function === 'expand')
const showUpscaleFactor = computed(
  () => isImageEdit.value && form.function === 'super_resolution'
)
const showIsSketch = computed(() => isImageEdit.value && form.function === 'doodle')
const EDIT_FUNCTION_LABELS: Record<string, string> = {
  stylization_all: '全局风格化 / 换色',
  stylization_local: '局部风格化',
  description_edit: '指令编辑 / 换色',
  description_edit_with_mask: '局部重绘（含蒙版）',
  remove_watermark: '去水印',
  expand: '扩图',
  super_resolution: '超分',
  colorization: '上色',
  doodle: '涂鸦',
  control_cartoon_feature: '卡通特征控制'
}
const editFunctionLabel = (item: string) => EDIT_FUNCTION_LABELS[item] ?? item
const editRefLabel = (index: number) => {
  if (index === 0) return '原图'
  if (maskRequired.value && index === 1) return '蒙版'
  return '素材'
}
const sizeTiers = computed(() => capability.value?.sizeTiers ?? [])
const selectedSizeTier = computed(() => sizeTiers.value.find((item) => item.tier === form.sizeTier))
const ratioOptions = computed(() => capability.value?.ratios ?? AI_GEN_RATIO_OPTIONS)
const maxCount = computed(() => capability.value?.maxCount ?? AI_GEN_MAX_COUNT)
const showUpscaleTimeHint = computed(
  () => (selectedSizeTier.value?.upscaleFactor ?? 1) > 1 && form.count > 1
)

const sizeTierLabel = (tier: AiGenerationApi.AiGenerationSizeTierVO) =>
  tier.upscaleFactor > 1
    ? `${tier.tier}（原生${tier.genLongEdge} ×${tier.upscaleFactor}超分）`
    : tier.tier

// 能力刷新后已选档位可能失效（如超分被关闭），纠正为首个可用档位，避免提交禁用档位
const ensureAvailableSizeTier = () => {
  if (isImageEdit.value || sizeTiers.value.length === 0) return
  if (sizeTiers.value.some((item) => item.tier === form.sizeTier && item.available)) return
  const fallback =
    sizeTiers.value.find((item) => item.tier === '1K' && item.available) ??
    sizeTiers.value.find((item) => item.available)
  if (fallback) form.sizeTier = fallback.tier
}

const loadCapability = async () => {
  capabilityLoading.value = true
  try {
    capability.value = await AiGenerationApi.getAiGenerationCapability(form.modelId)
  } catch {
    capability.value = undefined
  } finally {
    capabilityLoading.value = false
  }
  ensureAvailableSizeTier()
  if (isImageEdit.value) {
    if (!form.function || !editFunctions.value.includes(form.function)) {
      form.function = editFunctions.value[0]
    }
  } else {
    form.function = undefined
  }
}

watch(() => form.modelId, loadCapability)

const refMaterialIds = ref<number[]>([])
const refMaterialNames = reactive<Record<number, string>>({})

const creating = ref(false)
const previewPlan = ref<AiGenerationApi.AiGenerationPlanRespVO>()
const planDialogVisible = ref(false)
const currentPlan = ref<AiGenerationApi.AiGenerationPlanRespVO>()
const retryDialogVisible = ref(false)
const retrying = ref(false)
const snapshotVisible = ref(false)
const snapshotTaskId = ref(0)
const currentTask = ref<AiGenerationApi.AiGenerationRespVO>()
const resultItems = ref<GalleryItem[]>([])
const candidates = ref<AiGenerationApi.AiGenerationCandidateVO[]>([])
const candidateLoading = ref(false)
const candidateBusyId = ref<number | null>(null)
const writebackBusy = ref(false)
const candidateNotes = ref<Record<number, CandidateNote>>({})
const selectedCandidate = computed(
  () => candidates.value.find((item) => item.selectStatus === AI_CANDIDATE_STATUS_SELECTED)
)
// 后端超分失败时 errorMsg 以「超分阶段：」开头（BailianImageUpscaler），据此给出重试/降档提示
const isUpscaleFailed = computed(() => {
  const task = currentTask.value
  return task?.status === AI_GEN_STATUS_FAILED && !!task.errorMsg?.includes('超分阶段')
})

const polling = ref(false)
let pollTimer: number | undefined
let pollFailures = 0
const materialCache = new Map<number, MaterialApi.MaterialRespVO>()

const stopPolling = () => {
  if (pollTimer !== undefined) {
    window.clearInterval(pollTimer)
    pollTimer = undefined
  }
  polling.value = false
}

const applyTask = async (task: AiGenerationApi.AiGenerationRespVO) => {
  currentTask.value = task
  if (task.status === AI_GEN_STATUS_SUCCEEDED) {
    await Promise.all([
      resolveMaterials(task.resultMaterialIds ?? []).then((items) => {
        resultItems.value = items
      }),
      loadCandidates(task.id)
    ])
  } else {
    resultItems.value = []
    candidates.value = []
  }
}

const startPolling = (id: number) => {
  stopPolling()
  polling.value = true
  pollFailures = 0
  pollTimer = window.setInterval(async () => {
    try {
      const task = await AiGenerationApi.getAiGeneration(id)
      pollFailures = 0
      await applyTask(task)
      if (isAiGenTerminalStatus(task.status)) stopPolling()
    } catch {
      // 连续失败 3 次停止轮询，避免接口异常时无限重试
      if (++pollFailures >= 3) stopPolling()
    }
  }, AI_GEN_POLL_INTERVAL_MS)
}

const loadTask = async (id: number) => {
  stopPolling()
  const task = await AiGenerationApi.getAiGeneration(id)
  if (currentTask.value?.id !== task.id) {
    candidates.value = []
    loadCandidateNotes(task.id)
  }
  await applyTask(task)
  if (!isAiGenTerminalStatus(task.status)) startPolling(id)
}

const refreshIfCurrent = async (id: number) => {
  if (currentTask.value?.id === id) await loadTask(id)
}

// 006 未提供按 id 查询素材接口，分页拉取后按 id 匹配（素材按 id 倒序，新素材通常第一页命中）
const resolveMaterials = async (ids: number[]): Promise<GalleryItem[]> => {
  const missing = ids.filter((id) => !materialCache.has(id))
  if (missing.length > 0) {
    const wanted = new Set(missing)
    for (let pageNo = 1; pageNo <= 20 && wanted.size > 0; pageNo++) {
      const data = await MaterialApi.getMaterialPage({ pageNo, pageSize: 100 })
      for (const item of data.list) {
        if (wanted.has(item.id)) {
          materialCache.set(item.id, item)
          wanted.delete(item.id)
        }
      }
      if (data.list.length < 100) break
    }
  }
  return ids.map((id) => {
    const material = materialCache.get(id)
    return material
      ? { id, url: material.fileUrl, name: material.name }
      : { id, name: `素材#${id}（已删除或不可见）` }
  })
}

const buildParams = (): AiGenerationApi.AiGenParamsVO => {
  if (isImageEdit.value) {
    const params: AiGenerationApi.AiGenParamsVO = {
      function: form.function,
      n: form.n
    }
    if (seedEnabled.value && form.seed !== undefined && form.seed !== null) {
      params.seed = form.seed
    }
    if (form.baseImageUrl.trim()) params.baseImageUrl = form.baseImageUrl.trim()
    if (maskRequired.value && form.maskImageUrl.trim()) {
      params.maskImageUrl = form.maskImageUrl.trim()
    }
    if (showStrength.value && form.strength !== undefined && form.strength !== null) {
      params.strength = form.strength
    }
    if (showExpand.value) {
      if (form.topScale != null) params.topScale = form.topScale
      if (form.bottomScale != null) params.bottomScale = form.bottomScale
      if (form.leftScale != null) params.leftScale = form.leftScale
      if (form.rightScale != null) params.rightScale = form.rightScale
    }
    if (showUpscaleFactor.value && form.upscaleFactor != null) {
      params.upscaleFactor = form.upscaleFactor
    }
    if (showIsSketch.value) params.isSketch = form.isSketch
    return params
  }
  const params: AiGenerationApi.AiGenParamsVO = {
    sizeTier: form.sizeTier,
    ratio: form.ratio,
    count: form.count
  }
  if (negativePromptEnabled.value && form.negativePrompt.trim()) {
    params.negativePrompt = form.negativePrompt.trim()
  }
  if (seedEnabled.value && form.seed !== undefined && form.seed !== null) {
    params.seed = form.seed
  }
  return params
}

const handleGenerate = async () => {
  if (!form.modelId) {
    message.error('请选择生成模型')
    return
  }
  if (isImageEdit.value) {
    if (!form.function) {
      message.error('请选择图像编辑功能')
      return
    }
    if (!form.baseImageUrl.trim() && refMaterialIds.value.length === 0) {
      message.error('请填写原图 URL 或选择参考素材作为原图')
      return
    }
    if (maskRequired.value && !form.maskImageUrl.trim() && refMaterialIds.value.length < 2) {
      message.error('局部重绘需要蒙版 URL 或第 2 张参考素材作为蒙版')
      return
    }
  }
  if (promptSource.value === 'library' && !form.promptId) {
    message.error('请选择提示词')
    return
  }
  if (promptSource.value === 'library') {
    const missing = missingRequiredVariables()
    if (missing.length > 0) {
      message.error(`缺少必填提示词变量：${missing.join('、')}`)
      return
    }
  }
  if (promptSource.value === 'manual' && !form.prompt.trim()) {
    message.error('请填写提示词')
    return
  }
  const matrix = normalizeAiGenerationMatrix(matrixConfig.value)
  if (matrixConfig.value?.dimensions?.length && !matrix) {
    message.error('请完善批量矩阵的维度与取值，或关闭批量矩阵')
    return
  }
  creating.value = true
  try {
    previewPlan.value = await AiGenerationApi.previewAiGenerationPlan({
      requestId: generateUUID(),
      processId: props.processId,
      nodeCode: props.nodeCode,
      styleId: props.styleId,
      genType: AI_GEN_TYPE_IMAGE,
      modelId: form.modelId,
      params: buildParams(),
      refMaterialIds: refMaterialIds.value.length > 0 ? [...refMaterialIds.value] : undefined,
      promptId: promptSource.value === 'library' ? form.promptId : undefined,
      promptVariables: promptSource.value === 'library' ? buildPromptVariables() : undefined,
      prompt: promptSource.value === 'manual' ? form.prompt.trim() : undefined,
      matrix
    })
    planDialogVisible.value = true
  } finally {
    creating.value = false
  }
}

const handlePlanApproved = async (plan: AiGenerationApi.AiGenerationPlanRespVO) => {
  currentPlan.value = plan
  planDialogVisible.value = false
  message.success('生成计划已审批，任务已创建')
  const firstTaskId = plan.items?.find((item) => item.taskId && item.taskId > 0)?.taskId ?? 0
  emit('created', firstTaskId)
  emit('changed')
  if (firstTaskId) await loadTask(firstTaskId)
}

const handlePlanCanceled = () => {
  currentPlan.value = undefined
  previewPlan.value = undefined
  planDialogVisible.value = false
  emit('changed')
}

const handlePlanChanged = async () => {
  emit('changed')
  if (currentTask.value) await loadTask(currentTask.value.id)
}

const openSnapshot = (taskId: number) => {
  snapshotTaskId.value = taskId
  snapshotVisible.value = true
}

const retryTask = async (
  task: AiGenerationApi.AiGenerationRespVO,
  options: AiGenerationApi.AiGenerationRetryOptions = {}
) => {
  retrying.value = true
  try {
    await AiGenerationApi.retryAiGeneration(task.id, options)
    message.success('已重新提交生成')
    retryDialogVisible.value = false
    emit('changed')
    await loadTask(task.id)
  } finally {
    retrying.value = false
  }
}

const handleRetry = async () => {
  const task = currentTask.value
  if (!task) return
  if (task.status === AI_GEN_STATUS_OUTCOME_UNKNOWN) {
    retryDialogVisible.value = true
    return
  }
  await retryTask(task)
}

const handleRetryConfirm = async (payload: {
  confirmedUnknownBilling?: boolean
  confirmReason?: string
}) => {
  if (!currentTask.value) return
  await retryTask(currentTask.value, payload)
}

const handleCancel = async () => {
  if (!currentTask.value) return
  try {
    await message.confirm('确认取消该生成任务吗？')
  } catch {
    return
  }
  await AiGenerationApi.cancelAiGeneration(currentTask.value.id)
  message.success('任务已取消')
  emit('changed')
  await loadTask(currentTask.value.id)
}

const pickerVisible = ref(false)
const pickerLoading = ref(false)
const pickerList = ref<MaterialApi.MaterialRespVO[]>([])
const pickerTotal = ref(0)
const pickerQuery = reactive({
  pageNo: 1,
  pageSize: 12,
  name: '',
  categoryId: undefined as number | undefined
})
const pickerSelected = ref<number[]>([])

const loadPickerList = async () => {
  pickerLoading.value = true
  try {
    const data = await MaterialApi.getMaterialPage({
      ...pickerQuery,
      materialType: MATERIAL_TYPE_IMAGE
    })
    pickerList.value = data.list
    pickerTotal.value = data.total
    data.list.forEach((item) => {
      refMaterialNames[item.id] = item.name
    })
  } finally {
    pickerLoading.value = false
  }
}

const handlePickerQuery = () => {
  pickerQuery.pageNo = 1
  loadPickerList()
}

const openPicker = async () => {
  pickerSelected.value = [...refMaterialIds.value]
  pickerVisible.value = true
  await handlePickerQuery()
}

const isPickerSelected = (id: number) => pickerSelected.value.includes(id)

const togglePicker = (id: number) => {
  const index = pickerSelected.value.indexOf(id)
  if (index >= 0) {
    pickerSelected.value.splice(index, 1)
    return
  }
  if (isImageEdit.value && pickerSelected.value.length >= 2) {
    message.warning('图像编辑最多选择 2 张素材（原图 + 蒙版）')
    return
  }
  pickerSelected.value.push(id)
}

const confirmPicker = () => {
  refMaterialIds.value = [...pickerSelected.value]
  pickerVisible.value = false
}

const removeRefMaterial = (id: number) => {
  refMaterialIds.value = refMaterialIds.value.filter((item) => item !== id)
}

const refMaterialLabel = (id: number) => refMaterialNames[id] ?? `素材#${id}`

const loadCandidates = async (taskId: number) => {
  candidateLoading.value = true
  try {
    const list = await AiGenerationApi.getAiGenerationCandidateList(taskId)
    if (currentTask.value?.id !== taskId) return
    candidates.value = list
    for (const item of list) {
      if (!candidateNotes.value[item.id]) {
        candidateNotes.value[item.id] = { rating: 0, remark: '' }
      }
    }
  } catch {
    if (currentTask.value?.id === taskId) candidates.value = []
  } finally {
    candidateLoading.value = false
  }
}

const candidateNotesKey = (taskId: number) => `flymoo:ai:candidate-notes:${taskId}`

const loadCandidateNotes = (taskId: number) => {
  try {
    const raw = window.localStorage.getItem(candidateNotesKey(taskId))
    const parsed = raw ? JSON.parse(raw) : {}
    candidateNotes.value = parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    candidateNotes.value = {}
  }
}

const persistCandidateNotes = () => {
  const taskId = currentTask.value?.id
  if (!taskId) return
  try {
    window.localStorage.setItem(candidateNotesKey(taskId), JSON.stringify(candidateNotes.value))
  } catch {
    // 本地存储不可用时不影响主流程
  }
}

const formatCandidateIds = (ids?: number[]) =>
  ids && ids.length > 0 ? ids.map((id) => `#${id}`).join('、') : '无'

const handleSelectCandidate = async (item: AiGenerationApi.AiGenerationCandidateVO) => {
  const taskId = currentTask.value?.id
  if (!taskId || candidateBusyId.value !== null) return
  candidateBusyId.value = item.id
  try {
    await AiGenerationApi.selectAiGenerationCandidate({ taskId, candidateId: item.id })
    await loadCandidates(taskId)
    message.success('已选用该候选并回写节点输出')
    emit('changed')
  } finally {
    candidateBusyId.value = null
  }
}

const handleDiscardCandidate = async (item: AiGenerationApi.AiGenerationCandidateVO) => {
  const taskId = currentTask.value?.id
  if (!taskId || candidateBusyId.value !== null) return
  try {
    await ElMessageBox.confirm(`确认弃用候选 #${item.id}？弃用后不可再选用。`, '弃用确认', {
      type: 'warning',
      confirmButtonText: '弃用',
      cancelButtonText: '取消'
    })
  } catch {
    return
  }
  candidateBusyId.value = item.id
  try {
    await AiGenerationApi.discardAiGenerationCandidate({ taskId, candidateId: item.id })
    await loadCandidates(taskId)
    message.success('已弃用该候选')
    emit('changed')
  } finally {
    candidateBusyId.value = null
  }
}

const handleWriteBackSelected = async () => {
  const taskId = currentTask.value?.id
  if (!taskId || writebackBusy.value) return
  writebackBusy.value = true
  try {
    await AiGenerationApi.writeBackAiGenerationSelected(taskId)
    await loadCandidates(taskId)
    message.success('已按当前选用候选重新回写节点输出')
    emit('changed')
  } finally {
    writebackBusy.value = false
  }
}

const uploadFormRef = ref<InstanceType<typeof MaterialUploadForm>>()
const openRefineUpload = () => uploadFormRef.value?.open()
const handleRefineUploaded = async (material: { id: number; fileUrl: string; name: string }) => {
  const taskId = currentTask.value?.id
  if (!taskId) return
  try {
    await AiGenerationApi.addAiGenerationRefinedCandidate({ taskId, materialId: material.id })
    await loadCandidates(taskId)
    message.success('精修图已上传并替换为当前选用结果')
    emit('changed')
  } catch {
    // 接口错误提示由全局拦截器处理；保留已上传素材，便于重试
  }
}

onMounted(async () => {
  modelLoading.value = true
  try {
    // 平台取后端 AiPlatformEnum.TONG_YI 的枚举值（前端 AiPlatformEnum 常量未收录通义）
    const [modelList, promptPage, categoryList, requirementVars] = await Promise.all([
      ModelApi.getModelSimpleList(AiModelTypeEnum.IMAGE, 'TongYi'),
      PromptApi.getPromptPage({ pageNo: 1, pageSize: 100, status: CommonStatusEnum.ENABLE }),
      MaterialCategoryApi.getMaterialCategoryList(MATERIAL_TYPE_IMAGE),
      props.processId
        ? getRequirementVariables(props.processId).catch(() => ({}))
        : Promise.resolve({})
    ])
    models.value = modelList as AiModelSimpleVO[]
    prompts.value = promptPage.list
    categories.value = categoryList
    requirementVariables.value = requirementVars ?? {}
  } finally {
    modelLoading.value = false
  }
  await loadCapability()
})

onBeforeUnmount(stopPolling)

defineExpose({ loadTask, refreshIfCurrent })
</script>
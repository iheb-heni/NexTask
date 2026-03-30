<script setup>
import { ref, onMounted } from 'vue'
import { Trash2, Send } from 'lucide-vue-next'
import { formatDate } from '../../utils/time.js'

const props = defineProps({
  taskId: { type: Number, required: true },
})

const comments = ref([])
const newContent = ref('')
const sending    = ref(false)

async function fetchComments() {
  comments.value = await window.electronAPI.comments.getByTask(props.taskId)
}

async function addComment() {
  const content = newContent.value.trim()
  if (!content || sending.value) return
  sending.value = true
  try {
    const comment = await window.electronAPI.comments.create({
      task_id: props.taskId,
      content,
    })
    comments.value.push(comment)
    newContent.value = ''
  } finally {
    sending.value = false
  }
}

async function removeComment(id) {
  await window.electronAPI.comments.delete(id)
  comments.value = comments.value.filter(c => c.id !== id)
}

onMounted(fetchComments)
</script>

<template>
  <div>
    <!-- Comment list -->
    <div class="comment-list">
      <div
        v-for="comment in comments"
        :key="comment.id"
        class="comment-item"
      >
        <div class="comment-header">
          <span class="comment-time">{{ formatDate(comment.created_at) }}</span>
          <button class="btn-icon" style="padding:2px;" @click="removeComment(comment.id)">
            <Trash2 :size="12" />
          </button>
        </div>
        <p class="comment-content">{{ comment.content }}</p>
      </div>

      <div v-if="!comments.length" style="font-size:12px; color:var(--text-muted); padding:4px 2px;">
        No comments yet
      </div>
    </div>

    <!-- Add comment -->
    <div class="comment-add">
      <textarea
        v-model="newContent"
        class="comment-textarea"
        placeholder="Write a comment..."
        @keydown.ctrl.enter="addComment"
        @keydown.meta.enter="addComment"
      />
      <div style="display:flex; justify-content:flex-end;">
        <button
          class="btn btn-primary btn-sm"
          :disabled="!newContent.trim() || sending"
          @click="addComment"
        >
          <Send :size="12" />
          Post
        </button>
      </div>
    </div>
  </div>
</template>

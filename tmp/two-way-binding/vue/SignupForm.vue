<script setup>
import { ref } from 'vue';

const name = ref('');
const email = ref('');
const submitted = ref(false);

function handleSubmit() {
  submitted.value = true;
}
</script>

<template>
  <form @submit.prevent="handleSubmit">
    <label>
      Name
      <input v-model="name" />
    </label>

    <label>
      Email
      <input v-model="email" type="email" />
    </label>

    <button type="submit">Submit</button>

    <p>Live preview: {{ name }} &lt;{{ email }}&gt;</p>
    <p v-if="submitted">Submitted: {{ name }} ({{ email }})</p>
  </form>
</template>

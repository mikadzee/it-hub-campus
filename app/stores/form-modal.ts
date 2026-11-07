import { defineStore } from "pinia";

export interface FormField {
  name: string;
  label: string;
  type?: "text" | "textarea" | "email" | "url";
  placeholder?: string;
  required?: boolean;
}

export const useFormModalStore = defineStore("form-modal", () => {
  const name = ref("");
  const title = ref("");
  const fields = ref<FormField[]>([]);

  function open(formName: string, formTitle: string, formFields: FormField[]) {
    title.value = formTitle;
    fields.value = formFields;
    name.value = formName;
  }

  function close() {
    name.value = "";
    title.value = "";
    fields.value = [];
  }

  return { name, title, fields, open, close };
});

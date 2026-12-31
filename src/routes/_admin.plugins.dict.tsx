import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod/mini'
import { Dictionary } from '@/features/plugins/dictionary/page.dictionary'
import { paginationFields, searchText } from '@/utils/search'

const dictionarySearch = z.object({
  ...paginationFields,
  name: searchText,
  code: searchText,
  type_id: z.optional(z.union([z.int(), z.string().check(z.regex(/^\d+$/))])),
  fromPage: paginationFields.page,
  fromSize: paginationFields.size,
  label: searchText,
  value: searchText,
  status: searchText,
})

export const Route = createFileRoute('/_admin/plugins/dict')({
  validateSearch: dictionarySearch,
  component: Dictionary,
})

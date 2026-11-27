import 'vue'
declare module 'vue' {
  interface ComponentCustomProperties {
    $t: (source: string, values?: Record<string, string | number>) => string
  }
}
export {}

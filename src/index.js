import DeformableBox from './components/DeformableBox.vue'

// 导出组件
export { DeformableBox }

// 默认导出
export default DeformableBox

// 安装函数，用于Vue.use()
export function install(app) {
  app.component('DeformableBox', DeformableBox)
  app.component('deformable-box', DeformableBox)
  app.component('deformablebox', DeformableBox)
}

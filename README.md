# vue3-deformable-box

一个功能强大的Vue3可变形盒子组件，支持拖拽、拉伸、变形等操作。

## 特性

- 🎯 **可拖拽**: 支持整个盒子的拖拽移动
- 🔄 **可变形**: 支持角落和边缘控制点进行变形
- 🎨 **可定制**: 支持自定义颜色、样式和控制点形状
- 📱 **响应式**: 自适应容器大小变化
- 🎪 **插槽支持**: 支持在盒子内添加自定义HTML内容
- 🚫 **碰撞检测**: 防止盒子重叠和翻面（可配置）
- 📊 **事件丰富**: 提供完整的拖拽、变形事件
- 📏 **坐标单位**: 支持像素(px)和百分比(percent)两种坐标单位
- 🔘 **控制点样式**: 支持圆形和正方形控制点，可独立设置大小和颜色

## 安装

```bash
npm install vue3-deformable-box
```

## 使用方法

### 基本使用

```vue
<template>
  <div class="container">
    <DeformableBox 
      v-model="boxes"
      @box-move="handleBoxMove"
      @box-resize="handleBoxResize"
      @box-select="handleBoxSelect"
    />
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { DeformableBox } from 'vue3-deformable-box'

const boxes = ref([
  {
    corners: [
      { x: 80, y: 60 },
      { x: 240, y: 60 },
      { x: 240, y: 180 },
      { x: 80, y: 180 }
    ],
    fill: 'rgba(0, 170, 255, 0.3)',
    stroke: '#00EDFF'
  }
])

const handleBoxMove = ({ boxIndex, box }) => {
  console.log('盒子移动:', boxIndex, box)
}

const handleBoxResize = ({ boxIndex, box, type, subIndex }) => {
  console.log('盒子变形:', boxIndex, box, type, subIndex)
}

const handleBoxSelect = ({ boxIndex, type, subIndex }) => {
  console.log('盒子选择:', boxIndex, type, subIndex)
}
</script>

<style scoped>
.container {
  width: 800px;
  height: 600px;
  position: relative;
  border: 1px solid #ccc;
}
</style>
```

### 使用百分比坐标

```vue
<template>
  <div class="container">
    <DeformableBox 
      v-model="boxes"
      coord-unit="percent"
    />
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { DeformableBox } from 'vue3-deformable-box'

const boxes = ref([
  {
    corners: [
      { x: 0.1, y: 0.1 },
      { x: 0.3, y: 0.1 },
      { x: 0.3, y: 0.3 },
      { x: 0.1, y: 0.3 }
    ]
  }
])
</script>
```

### 自定义控制点样式

```vue
<template>
  <div class="container">
    <DeformableBox v-model="boxes" />
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { DeformableBox } from 'vue3-deformable-box'

const boxes = ref([
  {
    corners: [
      { x: 80, y: 60 },
      { x: 240, y: 60 },
      { x: 240, y: 180 },
      { x: 80, y: 180 }
    ],
    fill: 'rgba(0, 170, 255, 0.3)',
    stroke: '#00EDFF',
    // 控制点样式配置
    cornerHandleSize: 12,
    cornerHandleColor: '#FF5722',
    cornerHandleBorderColor: '#D84315',
    cornerHandleShape: 'round', // 'round' 或 'square'
    edgeHandleSize: 10,
    edgeHandleColor: '#9C27B0',
    edgeHandleBorderColor: '#7B1FA2',
    edgeHandleShape: 'square' // 'round' 或 'square'
  }
])
</script>
```

### 使用插槽添加内容

```vue
<template>
  <div class="container">
    <DeformableBox v-model="boxes">
      <template #box-0="{ box, boxIndex, boxBounds }">
        <div class="custom-content">
          <h3>盒子 {{ boxIndex + 1 }}</h3>
          <p>这是自定义内容</p>
        </div>
      </template>
    </DeformableBox>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { DeformableBox } from 'vue3-deformable-box'

const boxes = ref([
  {
    corners: [
      { x: 80, y: 60 },
      { x: 240, y: 60 },
      { x: 240, y: 180 },
      { x: 80, y: 180 }
    ]
  }
])
</script>

<style scoped>
.container {
  width: 800px;
  height: 600px;
  position: relative;
  border: 1px solid #ccc;
}

.custom-content {
  text-align: center;
  color: white;
  font-weight: bold;
}

.custom-content h3 {
  margin: 0 0 10px 0;
  font-size: 16px;
}

.custom-content p {
  margin: 0;
  font-size: 12px;
}
</style>
```

### 控制翻面和重叠行为

```vue
<template>
  <div class="container">
    <DeformableBox 
      v-model="boxes"
      :allow-flip="allowFlip"
      :allow-overlap="allowOverlap"
    />
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { DeformableBox } from 'vue3-deformable-box'

const boxes = ref([...])
const allowFlip = ref(true)    // 允许翻面
const allowOverlap = ref(false) // 禁止重叠
</script>
```

## API

### Props

| 属性 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `modelValue` | `Array` | `[]` | 盒子数据数组，支持v-model |
| `allowFlip` | `Boolean` | `true` | 是否允许盒子翻面 |
| `allowOverlap` | `Boolean` | `true` | 是否允许盒子重叠 |
| `coordUnit` | `String` | `'px'` | 坐标单位：'px' 或 'percent' |

### Events

| 事件名 | 参数 | 说明 |
|--------|------|------|
| `update:modelValue` | `(boxes: Array)` | v-model更新事件 |
| `box-move` | `{ boxIndex: number, box: Object }` | 盒子移动事件 |
| `box-resize` | `{ boxIndex: number, box: Object, type: string, subIndex: number }` | 盒子变形事件 |
| `box-select` | `{ boxIndex: number, type: string, subIndex: number }` | 盒子选择事件 |

### 盒子数据结构

```javascript
{
  corners: [
    { x: 80, y: 60 },  // 左上角 (像素坐标或百分比坐标)
    { x: 240, y: 60 }, // 右上角
    { x: 240, y: 180 }, // 右下角
    { x: 80, y: 180 }  // 左下角
  ],
  fill: 'rgba(0, 170, 255, 0.3)', // 填充颜色 (可选)
  stroke: '#00EDFF',               // 边框颜色 (可选)
  
  // 控制点样式配置 (可选)
  cornerHandleSize: 10,           // 角落控制点大小
  cornerHandleColor: '#4CAF50',   // 角落控制点颜色
  cornerHandleBorderColor: '#2E7D32', // 角落控制点边框颜色
  cornerHandleShape: 'round',     // 角落控制点形状：'round' 或 'square'
  
  edgeHandleSize: 8,              // 边缘控制点大小
  edgeHandleColor: '#2196F3',     // 边缘控制点颜色
  edgeHandleBorderColor: '#1976D2', // 边缘控制点边框颜色
  edgeHandleShape: 'round'        // 边缘控制点形状：'round' 或 'square'
}
```

### 插槽

组件为每个盒子提供具名插槽，插槽名为 `box-{index}`，其中 `index` 为盒子索引。

插槽参数：
- `box`: 当前盒子数据
- `boxIndex`: 盒子索引
- `boxBounds`: 盒子边界信息 `{ x, y, width, height }`
- `leftMidpoint`: 左边中点坐标
- `rightMidpoint`: 右边中点坐标

## 全局注册

```javascript
import { createApp } from 'vue'
import { DeformableBox } from 'vue3-deformable-box'

const app = createApp(App)
app.component('DeformableBox', DeformableBox)
app.mount('#app')
```

或者使用插件方式：

```javascript
import { createApp } from 'vue'
import DeformableBoxPlugin from 'vue3-deformable-box'

const app = createApp(App)
app.use(DeformableBoxPlugin)
app.mount('#app')
```

## 注意事项

1. 容器必须设置 `position: relative` 或 `position: absolute`
2. 坐标单位由 `coordUnit` 属性决定：
   - `'px'`: 使用像素坐标（默认）
   - `'percent'`: 使用百分比坐标（0-1范围）
3. 组件会根据 `allowFlip` 和 `allowOverlap` 参数自动处理碰撞检测
4. 当 `allowFlip` 为 `true` 时，允许盒子自相交
5. 支持鼠标拖拽和触摸操作
6. 组件会自动响应容器大小变化
7. 控制点样式可以针对每个盒子单独设置

## 开发

```bash
# 安装依赖
npm install

# 开发模式
npm run dev

# 构建
npm run build

# 类型检查
npm run type-check

# 代码检查
npm run lint
```

## 许可证

MIT

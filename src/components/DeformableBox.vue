<template>
  <div class="drag-container" ref="containerRef">
    <svg 
      :width="containerWidth" 
      :height="containerHeight" 
      class="svg-container"
      @mousedown="handleSvgMouseDown"
      @mousemove="handleSvgMouseMove"
      @mouseup="handleSvgMouseUp"
    >
      
      <!-- 拖拽的盒子 -->
      <g 
        v-for="(box, index) in boxes" 
        :key="index"
        class="box-group"
        :class="{ 'dragging': isDragging && dragBoxIndex === index }"
      >
        <!-- 盒子主体 -->
         <polygon
           :points="getPolygonPoints(box)"
           :fill="box.fill || 'rgba(0, 170, 255, 0.3)'"
           :stroke="box.stroke || '#00EDFF'"
           stroke-width="3"
           class="box-polygon"
           @mousedown.stop="handleBoxMouseDown($event, index, 'box')"
         />
        
                <!-- 角落控制点 -->
        <rect
          v-for="(corner, cornerIndex) in box.corners.filter(() => getCornerHandleShape(box) === 'square')"
          :key="`corner-square-${cornerIndex}`"
          :x="unitToPixelX(corner.x) - getCornerHandleSize(box) / 2"
          :y="unitToPixelY(corner.y) - getCornerHandleSize(box) / 2"
          :width="getCornerHandleSize(box)"
          :height="getCornerHandleSize(box)"
          :fill="getCornerHandleColor(box)"
          :stroke="getCornerHandleBorderColor(box)"
          stroke-width="2"
          :class="`corner-handle corner-handle-${cornerIndex}`"
          @mousedown.stop="handleBoxMouseDown($event, index, 'corner', cornerIndex)"
        />
        <circle
          v-for="(corner, cornerIndex) in box.corners.filter(() => getCornerHandleShape(box) !== 'square')"
          :key="`corner-circle-${cornerIndex}`"
          :cx="unitToPixelX(corner.x)"
          :cy="unitToPixelY(corner.y)"
          :r="getCornerHandleSize(box) / 2"
          :fill="getCornerHandleColor(box)"
          :stroke="getCornerHandleBorderColor(box)"
          stroke-width="2"
          :class="`corner-handle corner-handle-${cornerIndex}`"
          @mousedown.stop="handleBoxMouseDown($event, index, 'corner', cornerIndex)"
        />
        
                <!-- 边缘控制点 -->
         <rect
           v-for="(edge, edgeIndex) in getEdges(box).filter(() => getEdgeHandleShape(box) === 'square')"
           :key="`edge-square-${edgeIndex}`"
           :x="edge.x - getEdgeHandleSize(box) / 2"
           :y="edge.y - getEdgeHandleSize(box) / 2"
           :width="getEdgeHandleSize(box)"
           :height="getEdgeHandleSize(box)"
           :fill="getEdgeHandleColor(box)"
           :stroke="getEdgeHandleBorderColor(box)"
           stroke-width="1.5"
           :class="`edge-handle edge-handle-${edgeIndex}`"
           @mousedown.stop="handleBoxMouseDown($event, index, 'edge', edgeIndex)"
         />
         <circle
           v-for="(edge, edgeIndex) in getEdges(box).filter(() => getEdgeHandleShape(box) !== 'square')"
           :key="`edge-circle-${edgeIndex}`"
           :cx="edge.x"
           :cy="edge.y"
           :r="getEdgeHandleSize(box) / 2"
           :fill="getEdgeHandleColor(box)"
           :stroke="getEdgeHandleBorderColor(box)"
           stroke-width="1.5"
           :class="`edge-handle edge-handle-${edgeIndex}`"
           @mousedown.stop="handleBoxMouseDown($event, index, 'edge', edgeIndex)"
         />
         
         <!-- HTML内容插槽 -->
         <foreignObject
           :x="getBoxBounds(box).x"
           :y="getBoxBounds(box).y"
           :width="getBoxBounds(box).width"
           :height="getBoxBounds(box).height"
           class="html-content-area"
         >
            <div xmlns="http://www.w3.org/1999/xhtml" class="content-container">
              <slot
                :name="`box-${index}`"
                :box="box"
                :boxIndex="index"
                :boxBounds="getBoxBounds(box)"
                :leftMidpoint="getLeftMidpoint(box)"
                :rightMidpoint="getRightMidpoint(box)"
              >
              </slot>
            </div>
         </foreignObject>
       </g>
    </svg>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, watch, nextTick } from 'vue'

// 定义组件属性
const props = defineProps({
  // 盒子数据（支持v-model）
  modelValue: {
    type: Array,
    default: () => []
  },
  // 是否允许翻面
  allowFlip: {
    type: Boolean,
    default: true
  },
  // 是否允许重叠
  allowOverlap: {
    type: Boolean,
    default: true
  },
  // 坐标单位：'px' 或 'percent'（默认 px）
  coordUnit: {
    type: String,
    default: 'px',
    validator: (v) => v === 'px' || v === 'percent'
  }
  
})

// 每个 box 的样式覆盖（不存在则回退到全局 props）
const getCornerHandleSize = (box) => {
  return typeof box.cornerHandleSize === 'number' ? box.cornerHandleSize : 10
}
const getCornerHandleColor = (box) => {
  return box.cornerHandleColor ?? '#4CAF50'
}
const getCornerHandleBorderColor = (box) => {
  return box.cornerHandleBorderColor ?? '#2E7D32'
}
const getEdgeHandleSize = (box) => {
  return typeof box.edgeHandleSize === 'number' ? box.edgeHandleSize : 8
}
const getEdgeHandleColor = (box) => {
  return box.edgeHandleColor ?? '#2196F3'
}
const getEdgeHandleBorderColor = (box) => {
  return box.edgeHandleBorderColor ?? '#1976D2'
}

// 获取角落控制点形状：'round'（默认圆形）或 'square'（正方形）
const getCornerHandleShape = (box) => {
  return box.cornerHandleShape ?? 'round'
}

// 获取边缘控制点形状：'round'（默认圆形）或 'square'（正方形）
const getEdgeHandleShape = (box) => {
  return box.edgeHandleShape ?? 'round'
}

// 定义事件
const emit = defineEmits([
  'update:modelValue', // v-model更新事件
  'box-move',          // 盒子移动事件
  'box-resize',        // 盒子拉伸事件
  'box-select'         // 盒子选择事件
])

const containerRef = ref(null)
const containerWidth = ref(0)
const containerHeight = ref(0)
const isDragging = ref(false)
const dragType = ref('')
const dragBoxIndex = ref(-1)
const dragCornerIndex = ref(-1)
const dragEdgeIndex = ref(-1)
const startPos = ref({ x: 0, y: 0 })
const startBoxes = ref([])
const dragStartBoxes = ref([]) // 存储拖拽开始时的盒子状态

// 单位与像素转换辅助
const isPxUnit = () => props.coordUnit !== 'percent'
const unitToPixelX = (ux) => (isPxUnit() ? ux : ux * containerWidth.value)
const unitToPixelY = (uy) => (isPxUnit() ? uy : uy * containerHeight.value)
const pixelToUnitX = (px) => (isPxUnit() ? formatCoordinate(px) : formatCoordinate(px / containerWidth.value))
const pixelToUnitY = (py) => (isPxUnit() ? formatCoordinate(py) : formatCoordinate(py / containerHeight.value))

// 格式化坐标值，最多保留4位小数
const formatCoordinate = (value) => {
  return Math.round(value * 10000) / 10000
}

// 响应式盒子数据
const boxes = ref([...props.modelValue])

// 监听v-model数据变化
watch(() => props.modelValue, (newBoxes) => {
  boxes.value = [...newBoxes]
}, { deep: true })

const getPolygonPoints = (box) => {
  return box.corners.map(corner => {
    const pixelX = unitToPixelX(corner.x)
    const pixelY = unitToPixelY(corner.y)
    return `${pixelX},${pixelY}`
  }).join(' ')
}

const getEdges = (box) => {
  const edges = []
  for (let i = 0; i < box.corners.length; i++) {
    const current = box.corners[i]
    const next = box.corners[(i + 1) % box.corners.length]
    const edgeX = (current.x + next.x) / 2
    const edgeY = (current.y + next.y) / 2
    edges.push({
      x: unitToPixelX(edgeX),
      y: unitToPixelY(edgeY),
      startIndex: i,
      endIndex: (i + 1) % box.corners.length
    })
  }
  return edges
}

// 计算盒子的边界框（用于HTML内容区域）
const getBoxBounds = (box) => {
  const xs = box.corners.map(c => unitToPixelX(c.x))
  const ys = box.corners.map(c => unitToPixelY(c.y))
  const minX = Math.min(...xs)
  const maxX = Math.max(...xs)
  const minY = Math.min(...ys)
  const maxY = Math.max(...ys)
  
  return {
    x: minX,
    y: minY,
    width: maxX - minX,
    height: maxY - minY
  }
}

// 计算左边中点
const getLeftMidpoint = (box) => {
  const edges = getEdges(box)
  // 找到最左边的边（假设是第3条边，即左边）
  const leftEdge = edges[3]
  return {
    x: leftEdge.x,
    y: leftEdge.y
  }
}

// 计算右边中点
const getRightMidpoint = (box) => {
  const edges = getEdges(box)
  // 找到最右边的边（假设是第1条边，即右边）
  const rightEdge = edges[1]
  return {
    x: rightEdge.x,
    y: rightEdge.y
  }
}

const getMousePosition = (event) => {
  const svg = event.currentTarget
  const CTM = svg.getScreenCTM()
  const pixelX = (event.clientX - CTM.e) / CTM.a
  const pixelY = (event.clientY - CTM.f) / CTM.d
  return {
    x: isPxUnit() ? formatCoordinate(pixelX) : formatCoordinate(pixelX / containerWidth.value),
    y: isPxUnit() ? formatCoordinate(pixelY) : formatCoordinate(pixelY / containerHeight.value)
  }
}

// 计算多边形的有向面积（用于检测方向）
const calculateSignedArea = (corners) => {
  let area = 0
  const n = corners.length
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n
    area += corners[i].x * corners[j].y
    area -= corners[j].x * corners[i].y
  }
  return area / 2
}

// 检查多边形是否翻面（通过检测方向变化）
const isPolygonFlipped = (originalCorners, newCorners) => {
  const originalArea = calculateSignedArea(originalCorners)
  const newArea = calculateSignedArea(newCorners)
  
  // 如果面积符号发生变化，说明方向发生了改变（翻面）
  return (originalArea > 0 && newArea < 0) || (originalArea < 0 && newArea > 0)
}

// 检查多边形是否自相交（翻面）
const isPolygonSelfIntersecting = (corners) => {
  const n = corners.length
  for (let i = 0; i < n; i++) {
    const p1 = corners[i]
    const p2 = corners[(i + 1) % n]
    
    for (let j = i + 2; j < n; j++) {
      const p3 = corners[j]
      const p4 = corners[(j + 1) % n]
      
      // 跳过相邻的边
      if ((j + 1) % n === i) continue
      
      if (doLinesIntersect(p1, p2, p3, p4)) {
        return true
      }
    }
  }
  return false
}

// 射线法判断点是否在多边形内
const isPointInPolygon = (point, polygon) => {
  const { x, y } = point
  const corners = polygon.corners
  let inside = false
  
  for (let i = 0, j = corners.length - 1; i < corners.length; j = i++) {
    const xi = corners[i].x
    const yi = corners[i].y
    const xj = corners[j].x
    const yj = corners[j].y
    
    if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) {
      inside = !inside
    }
  }
  
  return inside
}

// 检查两个多边形是否重叠
const doPolygonsOverlap = (poly1, poly2) => {
  // 检查poly1的每个角点是否在poly2内
  for (const corner of poly1.corners) {
    if (isPointInPolygon(corner, poly2)) {
      return true
    }
  }
  
  // 检查poly2的每个角点是否在poly1内
  for (const corner of poly2.corners) {
    if (isPointInPolygon(corner, poly1)) {
      return true
    }
  }
  
  // 检查边是否相交
  for (let i = 0; i < poly1.corners.length; i++) {
    const p1 = poly1.corners[i]
    const p2 = poly1.corners[(i + 1) % poly1.corners.length]
    
    for (let j = 0; j < poly2.corners.length; j++) {
      const p3 = poly2.corners[j]
      const p4 = poly2.corners[(j + 1) % poly2.corners.length]
      
      if (doLinesIntersect(p1, p2, p3, p4)) {
        return true
      }
    }
  }
  
  return false
}

// 检查两条线段是否相交
const doLinesIntersect = (p1, p2, p3, p4) => {
  const ccw = (A, B, C) => {
    return (C.y - A.y) * (B.x - A.x) > (B.y - A.y) * (C.x - A.x)
  }
  
  return ccw(p1, p3, p4) !== ccw(p2, p3, p4) && ccw(p1, p2, p3) !== ccw(p1, p2, p4)
}

const doBoxesOverlap = (box1, box2) => {
  return doPolygonsOverlap(box1, box2)
}

// 应用边界约束，让盒子在边界处平滑停止，保持形状不变
const applyBoundaryConstraints = (box) => {
  const constrainedBox = JSON.parse(JSON.stringify(box))
  const unitMinX = 0
  const unitMaxX = isPxUnit() ? containerWidth.value : 1
  const unitMinY = 0
  const unitMaxY = isPxUnit() ? containerHeight.value : 1
  
  const xs = constrainedBox.corners.map(c => c.x)
  const ys = constrainedBox.corners.map(c => c.y)
  const minX = Math.min(...xs)
  const maxX = Math.max(...xs)
  const minY = Math.min(...ys)
  const maxY = Math.max(...ys)
  
  let offsetX = 0
  let offsetY = 0
  
  if (minX < unitMinX) {
    offsetX = unitMinX - minX
  } else if (maxX > unitMaxX) {
    offsetX = unitMaxX - maxX
  }
  if (minY < unitMinY) {
    offsetY = unitMinY - minY
  } else if (maxY > unitMaxY) {
    offsetY = unitMaxY - maxY
  }
  
  if (offsetX !== 0 || offsetY !== 0) {
    for (const corner of constrainedBox.corners) {
      corner.x = formatCoordinate(corner.x + offsetX)
      corner.y = formatCoordinate(corner.y + offsetY)
    }
  }
  return constrainedBox
}

// 检查碰撞并应用约束（移动和拉伸过程中允许重叠，但不允许翻面）
const checkCollisionAndConstraints = (boxIndex, newBox) => {
  // 1. 首先应用边界约束
  const boundaryConstrainedBox = applyBoundaryConstraints(newBox)
  
  // 2. 检查多边形是否翻面（如果不允许翻面）
  if (!props.allowFlip) {
    const originalBox = startBoxes.value[boxIndex]
    if (isPolygonFlipped(originalBox.corners, boundaryConstrainedBox.corners)) {
      console.log(`拖拽过程中检测到盒子 ${boxIndex} 发生翻面，阻止移动`)
      return null
    }
  }
  
  // 3. 检查多边形是否自相交（仅当不允许翻面时）
  if (!props.allowFlip && isPolygonSelfIntersecting(boundaryConstrainedBox.corners)) {
    console.log(`拖拽过程中检测到盒子 ${boxIndex} 自相交，阻止移动`)
    return null
  }
  
  // 4. 移动和拉伸过程中不检查碰撞，允许重叠
  // 碰撞检测将在移动结束时进行
  
  // 5. 返回约束后的盒子
  return boundaryConstrainedBox
}

// 检查移动后的最终状态是否合法（移动结束后不允许重叠和翻面）
const checkFinalState = (boxIndex, newBox) => {
  // 1. 应用边界约束
  const boundaryConstrainedBox = applyBoundaryConstraints(newBox)
  
  // 2. 检查多边形是否翻面（如果不允许翻面）
  if (!props.allowFlip) {
    const originalBox = dragStartBoxes.value[boxIndex]
    if (isPolygonFlipped(originalBox.corners, boundaryConstrainedBox.corners)) {
      console.log(`最终状态检测：盒子 ${boxIndex} 发生翻面，将回退到上一次合法状态`)
      return false
    }
  }
  
  // 3. 检查多边形是否自相交（仅当不允许翻面时）
  if (!props.allowFlip && isPolygonSelfIntersecting(boundaryConstrainedBox.corners)) {
    console.log(`最终状态检测：盒子 ${boxIndex} 自相交，将回退到上一次合法状态`)
    return false
  }
  
  // 4. 检查与其他盒子的碰撞（如果不允许重叠）
  if (!props.allowOverlap) {
    for (let i = 0; i < boxes.value.length; i++) {
      if (i !== boxIndex && doBoxesOverlap(boundaryConstrainedBox, boxes.value[i])) {
        console.log(`最终状态检测：盒子 ${boxIndex} 与盒子 ${i} 重叠，将回退到上一次合法状态`)
        return false
      }
    }
  }
  
  return true
}

const handleBoxMouseDown = (event, boxIndex, type, subIndex = -1) => {
  event.preventDefault()
  
  isDragging.value = true
  dragType.value = type
  dragBoxIndex.value = boxIndex
  dragCornerIndex.value = type === 'corner' ? subIndex : -1
  dragEdgeIndex.value = type === 'edge' ? subIndex : -1
  
  const mousePos = getMousePosition(event)
  startPos.value = mousePos
  startBoxes.value = JSON.parse(JSON.stringify(boxes.value))
  
  // 保存拖拽开始时的状态
  dragStartBoxes.value = JSON.parse(JSON.stringify(boxes.value))
  
  // 触发选择事件
  emit('box-select', { boxIndex, type, subIndex })
}

const handleSvgMouseMove = (event) => {
  if (!isDragging.value) return
  
  // 检查鼠标是否在容器内
  if (containerRef.value) {
    const rect = containerRef.value.getBoundingClientRect()
    const mouseX = event.clientX
    const mouseY = event.clientY
    
    // 如果鼠标在容器外，结束拖拽
    if (mouseX < rect.left || mouseX > rect.right || mouseY < rect.top || mouseY > rect.bottom) {
      console.log('鼠标移动到容器外，结束拖拽')
      endDrag()
      return
    }
  }
  
  const mousePos = getMousePosition(event)
  const deltaX = mousePos.x - startPos.value.x
  const deltaY = mousePos.y - startPos.value.y
  
  const boxIndex = dragBoxIndex.value
  const newBox = JSON.parse(JSON.stringify(startBoxes.value[boxIndex]))
  
  if (dragType.value === 'box') {
    newBox.corners = newBox.corners.map(corner => ({
      x: formatCoordinate(corner.x + deltaX),
      y: formatCoordinate(corner.y + deltaY)
    }))
  } else if (dragType.value === 'corner') {
    const cornerIndex = dragCornerIndex.value
    newBox.corners[cornerIndex] = {
      x: formatCoordinate(newBox.corners[cornerIndex].x + deltaX),
      y: formatCoordinate(newBox.corners[cornerIndex].y + deltaY)
    }
  } else if (dragType.value === 'edge') {
    const edgeIndex = dragEdgeIndex.value
    const edges = getEdges(startBoxes.value[boxIndex])
    const edge = edges[edgeIndex]
    
    const startCorner = startBoxes.value[boxIndex].corners[edge.startIndex]
    const endCorner = startBoxes.value[boxIndex].corners[edge.endIndex]
    const edgeVector = {
      x: endCorner.x - startCorner.x,
      y: endCorner.y - startCorner.y
    }
    
    const edgeLength = Math.sqrt(edgeVector.x * edgeVector.x + edgeVector.y * edgeVector.y)
    
    if (edgeLength > 0) {
      const normalizedVector = {
        x: edgeVector.x / edgeLength,
        y: edgeVector.y / edgeLength
      }
      
      const perpendicularVector = {
        x: -normalizedVector.y,
        y: normalizedVector.x
      }
      
      const perpendicularDelta = deltaX * perpendicularVector.x + deltaY * perpendicularVector.y
      
      newBox.corners[edge.startIndex] = {
        x: formatCoordinate(startCorner.x + perpendicularDelta * perpendicularVector.x),
        y: formatCoordinate(startCorner.y + perpendicularDelta * perpendicularVector.y)
      }
      
      newBox.corners[edge.endIndex] = {
        x: formatCoordinate(endCorner.x + perpendicularDelta * perpendicularVector.x),
        y: formatCoordinate(endCorner.y + perpendicularDelta * perpendicularVector.y)
      }
    }
  }
  
  // 移动和拉伸过程中允许重叠，只应用边界约束
  const result = checkCollisionAndConstraints(boxIndex, newBox)
  if (result !== null) {
    boxes.value[boxIndex] = result
    
    // 触发移动/拉伸事件
    if (dragType.value === 'box') {
      emit('box-move', { boxIndex, box: result })
    } else {
      emit('box-resize', { boxIndex, box: result, type: dragType.value, subIndex: dragCornerIndex.value || dragEdgeIndex.value })
    }
    
         // 触发v-model更新事件
     emit('update:modelValue', [...boxes.value])
  }
}

const handleSvgMouseUp = () => {
  endDrag()
}

// 结束拖拽的通用函数
const endDrag = () => {
  if (isDragging.value) {
    const boxIndex = dragBoxIndex.value
    
    // 移动结束后检查最终状态是否合法
    if (boxIndex >= 0 && boxes.value[boxIndex]) {
      const finalStateValid = checkFinalState(boxIndex, boxes.value[boxIndex])
      
      if (!finalStateValid) {
        console.log(`移动结束：检测到重叠或翻面，回退到拖拽开始时的状态`)
        // 回退到拖拽开始时的状态
        boxes.value = JSON.parse(JSON.stringify(dragStartBoxes.value))
        emit('update:modelValue', [...boxes.value])
      } else {
        console.log(`移动结束：最终状态合法，保持当前位置`)
      }
    }
  }
  
  isDragging.value = false
  dragType.value = ''
  dragBoxIndex.value = -1
  dragCornerIndex.value = -1
  dragEdgeIndex.value = -1
}

// 全局鼠标事件处理
const handleGlobalMouseUp = (event) => {
  // 如果鼠标在容器外释放，结束拖拽
  if (isDragging.value && containerRef.value) {
    const rect = containerRef.value.getBoundingClientRect()
    const mouseX = event.clientX
    const mouseY = event.clientY
    
    // 检查鼠标是否在容器外
    if (mouseX < rect.left || mouseX > rect.right || mouseY < rect.top || mouseY > rect.bottom) {
      console.log('鼠标在容器外释放，结束拖拽')
      endDrag()
    }
  }
}

const handleSvgMouseDown = (event) => {
  if (event.target.tagName === 'svg' || event.target.tagName === 'rect') {
    handleSvgMouseUp()
  }
}

const updateContainerSize = () => {
  if (containerRef.value) {
    containerWidth.value = containerRef.value.clientWidth
    containerHeight.value = containerRef.value.clientHeight
  }
}



onMounted(async () => {

  await nextTick()

  updateContainerSize()
  
  // 监听窗口大小变化
  window.addEventListener('resize', updateContainerSize)
  
  // 添加全局鼠标事件监听
  document.addEventListener('mouseup', handleGlobalMouseUp)
})

onUnmounted(() => {
  // 移除窗口大小变化监听
  window.removeEventListener('resize', updateContainerSize)
  
  // 移除全局鼠标事件监听
  document.removeEventListener('mouseup', handleGlobalMouseUp)
})
</script>

<style scoped>
.drag-container {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  overflow: visible;
  user-select: none;
}

.svg-container {
  width: 100%;
  height: 100%;
  cursor: default;
  overflow: visible;
}

.box-group {
  cursor: move;
}

.box-group.dragging {
  cursor: grabbing;
}

.box-polygon {
  cursor: move;
  transition: none;
  pointer-events: auto;
}

.corner-handle {
  transition: none;
  cursor: pointer;
}

.corner-handle-0 {
  cursor: nw-resize;
}

.corner-handle-1 {
  cursor: ne-resize;
}

.corner-handle-2 {
  cursor: se-resize;
}

.corner-handle-3 {
  cursor: sw-resize;
}

.edge-handle {
  transition: none;
  opacity: 0;
  cursor: pointer;
}

.box-group:hover .edge-handle {
  opacity: 1;
}

.edge-handle-0 {
  cursor: ns-resize;
}

.edge-handle-1 {
  cursor: ew-resize;
}

.edge-handle-2 {
  cursor: ns-resize;
}

.edge-handle-3 {
  cursor: ew-resize;
}

/* HTML内容区域样式 */
.html-content-area {
  pointer-events: none;
  overflow: visible;
}

.content-container {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: none;
}
</style>

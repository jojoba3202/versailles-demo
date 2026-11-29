# V2 实际 Chromium 浏览器回归测试

- PASS 启动页面正常
- PASS 第一日历史基线
- PASS 地图移动后进入聊天
- PASS 两轮问答不扣行动点
- PASS 未知议题不预测未来
- PASS 四轮限制
- PASS 正式行动扣一次且锁定
- PASS 会谈记录可展开
- PASS 存档包含对话
- PASS 恢复后会谈锁定且记录存在
- PASS 第1日状态
- PASS 第2日状态
- PASS 第3日状态
- PASS 第4日状态
- PASS 第5日状态
- PASS 最终决议编辑器
- PASS 结局生成并显示正文
- PASS 主题权限按日解锁
- PASS 研究档案51条
- PASS 顾维钧6条
- PASS 研究笔记检索
- PASS 原始PDF链接存在
- PASS 无浏览器运行错误

测试方式：Chromium set_content 内联资源（当前环境阻止直接页面导航；存档使用内存模拟），真实点击聊天、选择行动、恢复存档；日程推进通过原 endDay 函数触发，签署编辑器及研究档案实际点击。未进行全结局穷举、真实LLM或跨浏览器测试。

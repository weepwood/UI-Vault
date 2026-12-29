# 表单错误摘要

参考 [GOV.UK Error summary](https://design-system.service.gov.uk/components/error-summary/)、[Recover from validation errors](https://design-system.service.gov.uk/patterns/validation/)及 [GOV.UK Frontend](https://github.com/alphagov/govuk-frontend)。

## 可复用方法

提交失败时移动焦点到摘要，再按 DOM 顺序列出具体可修复项。错误信息与字段提示建立关联，不依赖颜色或 placeholder。用户修正某一项后，保留其他字段输入；首次提交前不要一键入就显示错误。演示只校验本地字段；宿主的 API 必须重新校验，并保留后端错误和超时状态。邮箱的格式约束不应比业务实际需要更严格。

验收：空表提交后焦点到摘要；链接可把焦点送至正确字段；改对一项后只去除一项；没有错误后消除摘要；未发送网络请求。


代码、文案及样例数据为本仓原创；外部来源只作方法参考，未打包第三方代码或媒体。

## 视觉与状态反馈

摘要标题显示尚待修正的数量，数字随错误链接一起更新，不单独创建播报区。宽屏将登记资料和检查区并排，窄屏将检查区放在输入框之前。首次提交前只显示未填写或待检查，失败后改为可直接定位到字段的错误列表。修正全部问题后显示通过状态，点击提交后在检查区显示本地回执，全程不发送请求。

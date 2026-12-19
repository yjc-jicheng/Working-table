# 组会资料预览

PDF 在工作台内直接预览。PPT、PPTX 由工作台鉴权后将所选附件的字节发送给同机 LibreOffice 容器，按需转换为 PDF。预览显示静态页面，动画、嵌入媒体和特殊字体可能与 PowerPoint 不同；请下载原件查看完整演示。

## 部署

在服务器项目根目录运行以下命令。构建需要访问 Alpine 软件源，运行时只使用 Docker 内部网络。

```sh
docker compose -f deploy/preview/compose.yaml up -d --build
docker network connect pfjilab-preview-net pfjilab-work
docker exec pfjilab-work node -e "fetch('http://pfjilab-preview:3000/health').then(r => { console.log(r.status); process.exitCode = r.status === 204 ? 0 : 1; })"
```

健康检查应返回 204。初次启动后，用已登录的组内账号上传一份包含中文文字的测试 PPTX，确认预览能显示幻灯片，且下载仍获得原文件。反向代理应允许 50 MB 请求体，预览读取超时应至少 60 秒。

上面的网络连接会在普通容器重启后保留。如果使用 Compose 重建工作台容器，需重新执行连接命令；也可以直接将内部网络加入工作台的 Compose 配置，**保留其原有网络**。使用默认网络的服务示例：

```yaml
services:
  work:
    networks: [default, preview]
networks:
  preview:
    external: true
    name: pfjilab-preview-net
```

服务不发布宿主机端口，不挂载附件目录或工作台配置。容器用非特权用户运行，每次只转换一个演示文稿。上传上限 50 MB，预览输出上限 64 MB，转换上限 40 秒；临时文件和用户配置均在独立的内存目录中，用完删除。预览繁忙、文件受密码保护或转换失败时，仍可从工作台下载原件。

## 停用幻灯片转换

先移除工作台的内部网络连接，再停止服务。若已把该网络写入工作台的 Compose 配置，也应同步移除其引用。

```sh
docker network disconnect pfjilab-preview-net pfjilab-work
docker compose -f deploy/preview/compose.yaml down
```

停用后 PDF 预览与文件下载仍可使用。

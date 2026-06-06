# EC2 部署说明

本项目是 `Rsbuild + React + TypeScript` 静态站点。当前推荐部署方案是：

- 使用已有 EC2 实例
- EC2 绑定可用的 SSM Instance Profile
- 本地构建 `dist/`
- 将构建产物打包为 `.tar.gz`
- 通过 SSM 分块写入实例
- 解压到 `/usr/share/nginx/html`
- 由 Nginx 托管静态资源

该方案不依赖 SSH、SCP、S3 或 8080 临时上传服务。

## 当前实例

```text
Instance ID: i-0a1e2e67fe41c4058
Region:      ap-southeast-1
Public URL:  http://47.128.245.53/
```

## EC2 前置条件

实例需要绑定 IAM Instance Profile，并且该角色需要包含 AWS 托管策略：

```text
AmazonSSMManagedInstanceCore
```

当前使用的 Instance Profile：

```text
ShicangEc2SsmRole
```

实例还需要能访问 AWS Systems Manager。公网实例通常需要可用的出站网络；私网实例需要配置 SSM 相关 VPC Endpoint。

## 本地 AWS 权限

执行部署的 IAM 用户需要：

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "ec2:DescribeInstances",
        "ssm:SendCommand",
        "ssm:GetCommandInvocation",
        "ssm:ListCommandInvocations",
        "ssm:ListCommands"
      ],
      "Resource": "*"
    }
  ]
}
```

如需检查实例状态，可额外增加：

```text
ec2:DescribeInstanceStatus
```

## 部署命令

```bash
chmod +x deploy/deploy-ec2.sh
AWS_PROFILE_NAME=default \
AWS_REGION=ap-southeast-1 \
INSTANCE_ID=i-0a1e2e67fe41c4058 \
./deploy/deploy-ec2.sh
```

脚本默认值已经指向当前实例，因此通常也可以直接运行：

```bash
./deploy/deploy-ec2.sh
```

## 脚本会执行什么

1. 检查目标实例的 SSM 命令通道。
2. 执行 `npm run build`。
3. 使用 `COPYFILE_DISABLE=1 tar` 打包 `dist/`，避免 macOS 生成 `._*` 辅助文件。
4. 将 `.deploy/dist.tar.gz` 编码为 base64 分块。
5. 通过 `aws ssm send-command` 逐块写入 `/tmp/shicang-dist.b64`。
6. 在实例上解码为 `/tmp/shicang-dist.tar.gz`。
7. 确保 Nginx 安装并配置 SPA fallback。
8. 清空 `/usr/share/nginx/html` 并解压新产物。
9. 删除潜在 `._*` 文件。
10. 重启 Nginx。
11. 验证公网首页返回 HTML。

## 可配置环境变量

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `AWS_PROFILE_NAME` | `default` | 本地 AWS CLI profile |
| `AWS_REGION` | `ap-southeast-1` | EC2 所在区域 |
| `INSTANCE_ID` | `i-0a1e2e67fe41c4058` | 目标 EC2 实例 |
| `REMOTE_ROOT` | `/usr/share/nginx/html` | Nginx 静态目录 |
| `PUBLIC_URL` | 自动读取公网 IP | 部署后验证 URL |
| `CHUNK_SIZE` | `6000` | base64 分块大小 |

## 安全组

推荐仅开放：

```text
80/tcp  0.0.0.0/0
```

不再需要：

```text
22/tcp
8080/tcp
```

如果之前保留了 8080 上传端口，可以在安全组中移除。

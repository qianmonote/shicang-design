# EC2 部署说明

本项目是 `Rsbuild + React + TypeScript` 静态站点。当前部署方案已简化为：

- 创建一台 EC2
- 通过 User Data 安装 Nginx
- 本地构建 `dist/`
- 通过 SSH/SCP 直接上传静态资源到 EC2
- Nginx 托管 `/usr/share/nginx/html`

该方案不需要 S3、IAM Role、Instance Profile 或 SSM。

## 需要的 AWS 权限

见 [deploy/aws-deploy-policy.json](../deploy/aws-deploy-policy.json)。

如果让脚本自动创建 SSH key，核心权限是：

- `sts:GetCallerIdentity`
- `ec2:CreateKeyPair`
- `ec2:CreateSecurityGroup`
- `ec2:AuthorizeSecurityGroupIngress`
- `ec2:DescribeVpcs`
- `ec2:DescribeSecurityGroups`
- `ec2:DescribeInstances`
- `ec2:RunInstances`
- `ec2:CreateTags`
- `ssm:GetParameter`，仅用于读取最新 Amazon Linux 2023 AMI ID

如果你已经有 EC2 Key Pair，并提供本地 `.pem` 私钥文件，则不需要 `ec2:CreateKeyPair`。

## 部署命令

```bash
chmod +x deploy/deploy-ec2.sh deploy/ec2-user-data.sh
AWS_PROFILE_NAME=default AWS_REGION=ap-southeast-1 INSTANCE_TYPE=t3.micro ./deploy/deploy-ec2.sh
```

使用已有 EC2 Key Pair：

```bash
AWS_PROFILE_NAME=default \
AWS_REGION=ap-southeast-1 \
INSTANCE_TYPE=t3.micro \
EC2_KEY_NAME=你的KeyPair名称 \
EC2_KEY_PATH=/本机/私钥路径.pem \
./deploy/deploy-ec2.sh
```

默认会：

1. 执行 `npm run build`
2. 打包 `dist/` 为 `.deploy/dist.tar.gz`
3. 创建或复用 EC2 Key Pair
4. 创建或复用安全组
5. 开放 80 端口给公网访问
6. 开放 22 端口用于本次 SSH/SCP 上传
7. 启动 Amazon Linux 2023 EC2
8. SCP 上传静态资源
9. 解压到 `/usr/share/nginx/html`
10. 输出 `http://EC2_PUBLIC_IP`

## 限制 SSH 来源

默认 `SSH_CIDR=0.0.0.0/0`，方便首次部署。更安全的方式是限制为你的公网 IP：

```bash
SSH_CIDR="你的公网IP/32" ./deploy/deploy-ec2.sh
```

## 产物

部署完成后会输出：

- Instance ID
- Public URL
- SSH key 路径

SSH key 默认保存在：

```bash
.deploy/shicang-deploy-key.pem
```

# 4장. 보이지 않는 절반: 서버, 그리고 데이터가 날아간 날

책 본문에 나온 프롬프트, 터미널 명령, 예제 파일을 나온 순서대로 모았습니다. 앞뒤 설명은 책을 함께 봐 주세요.

## 서버가 하는 일 세 가지

**파일**

```
@Scheduled(cron = "0 0/5 * * * ?")
```

## 서버가 생기면 바뀌는 것 세 가지

**파일**

```
-- Migration: add lesson_emoji column to lessons
ALTER TABLE lessons ADD COLUMN lesson_emoji VARCHAR(10) NULL;
```

## 서버 한 대로 끝나지 않는다: S3, CloudFront, CloudWatch

**파일**

```
GET https://api.wonynote.com/trainees/15
```

**파일**

```
{
  "id": 15,
  "name": "김지수",
  "status": "ACTIVE",
  "photoUrl": "https://storage.wonynote.com/trainees/15.jpg"
}
```

## 기본 4-1. 서버가 필요한지 정하고 AWS 계정 만들기

**AI에게** · 서버가 필요한지부터 묻는다.

```text
지금 이 앱은 데이터를 폰 안에만 저장해. 로그인을 붙이고, 폰을 바꿔도 데이터가 남게 하려면 뭐가 필요해? 서버가 필요하면 제일 단순한 구성으로 알려줘.
```

**AI에게**

```text
서버를 직접 만드는 것과 수파베이스 같은 서비스를 쓰는 것 중에 내 앱에는 뭐가 맞는지 비교해줘. 앞으로 붙일 기능은 [정해진 시각의 알림, 결제 같은 것]이야. 무료 플랜의 조건과 나중에 옮겨야 할 때 드는 수고도 같이 알려줘.
```

**AI에게** · 요금이 걱정될 때.

```text
AWS 요금이 한 달에 얼마 이상 나오면 메일이 오게 하고 싶어. 콘솔에서 뭘 눌러야 하는지 알려줘.
```

## 기본 4-2. 로컬 서버 만들기: MySQL, Docker, 개발 도구

**파일**

```
jdbc-url: jdbc:mysql://localhost:3306/myapp
username: myapp
password: ********
```

**파일**

```
SELECT * FROM trainees WHERE trainees_id = 1;
INSERT INTO trainees (trainees_name, trainees_gender) VALUES ('김지수', '여');
UPDATE trainees SET trainee_status = 'EXPIRED' WHERE trainees_id = 1;
DELETE FROM trainees WHERE trainees_id = 1;
```

**AI에게** · MySQL 컨테이너 띄우기.

```text
내 맥에 Docker로 MySQL 8.0을 띄워줘. 컨테이너 이름은 myapp-mysql, 포트는 3306. 데이터는 볼륨에 저장해서 컨테이너를 지워도 남게 해줘. 앱 서버가 쓸 데이터베이스(myapp)와 접속 계정도 하나 만들어줘. 비밀번호는 명령에 적지 말고 내가 넣을 자리를 알려줘.
```

**터미널**

```bash
docker run -d --name myapp-mysql -p 3306:3306 -v myapp_mysqldata:/var/lib/mysql -e MYSQL_ROOT_PASSWORD=관리자비밀번호 -e MYSQL_DATABASE=myapp -e MYSQL_USER=myapp -e MYSQL_PASSWORD=비밀번호 mysql:8.0
```

**파일**

```
CREATE USER 'myapp'@'%' IDENTIFIED BY '비밀번호';
GRANT ALL PRIVILEGES ON myapp.* TO 'myapp'@'%';
ALTER USER 'myapp'@'%' IDENTIFIED BY '새비밀번호';
```

**AI에게** · 서버 프로젝트 만들기.

```text
이 앱에 서버를 붙이자. 회원과 수업 데이터를 서버에 저장하고 앱이 서버에서 읽어오게 해줘. 서버 프로젝트는 별도 폴더에 자바와 스프링 부트로 만들어줘. 데이터베이스는 방금 Docker로 띄운 MySQL을 써. 일단 내 맥에서 돌려보자.
```

**파일**

```
CREATE TABLE trainees (
  trainees_id     BIGINT AUTO_INCREMENT PRIMARY KEY,
  trainees_name   VARCHAR(50) NOT NULL,
  trainees_gender VARCHAR(10),
  trainee_status  VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
```

**파일**

```
CREATE TABLE lessons (
  lessons_id   BIGINT AUTO_INCREMENT PRIMARY KEY,
  trainees_id  BIGINT NOT NULL,
  lesson_date  DATETIME NOT NULL,
  lesson_memo  VARCHAR(500),
  FOREIGN KEY (trainees_id) REFERENCES trainees (trainees_id)
);
```

**AI에게** · 표 만들기.

```text
회원(이름, 성별, 상태, 등록 시각)과 수업(어느 회원의 수업인지, 수업 날짜와 시각, 메모)을 저장할 표를 만들어줘. 표를 만드는 SQL을 먼저 보여주고, 컬럼마다 왜 그 종류와 규칙으로 했는지 한 줄씩 설명해줘. 내가 확인하면 로컬 MySQL에 만들어줘.
```

**AI에게** · 기본 API 만들기.

```text
회원 API를 만들어줘. 목록 보기(GET /trainees), 한 명 보기(GET /trainees/{번호}), 등록(POST /trainees), 수정(PUT /trainees/{번호}), 삭제(DELETE /trainees/{번호}). 다 만들면 API마다 주소, 보내는 내용, 돌아오는 답의 예를 표로 정리해줘. 앱의 회원 화면도 폰 안이 아니라 이 API로 저장하고 읽게 바꿔줘.
```

**파일**

```
@PostMapping("/trainees")
public Trainee create(@RequestBody Trainee request) {
    Trainee saved = traineeRepository.save(request);
    return saved;
}
```

**AI에게**

```text
로컬 MySQL(myapp-mysql 컨테이너)에 터미널로 접속하는 명령을 알려줘. 방금 앱에서 등록한 회원이 trainees 표에 들어갔는지 확인하는 SELECT 문도 같이 써줘.
```

**AI에게** · 어디에 걸지 모를 때.

```text
앱에서 회원을 등록하면 서버의 어느 파일 몇 번째 줄을 지나가? 거기에 브레이크포인트를 걸어서 앱이 보낸 값을 보고 싶어. 줄 위치만 알려줘.
```

**AI에게**

```text
서버의 회원 저장 API를 curl로 불러보는 명령을 알려줘. 성공할 때와 일부러 틀렸을 때 답이 어떻게 다른지 보고 싶어.
```

**AI에게**

```text
이 서버에서 시각을 어느 시간대 기준으로 저장하고 보여주는지 정리해줘. 데이터베이스, 서버, 앱이 같은 기준을 쓰는지 확인하고, 그 기준을 규칙서에 한 줄로 적어줘.
```

## 기본 4-3. 로그인 붙이기: 카카오와 애플

**AI에게**

```text
앱에 카카오 로그인과 애플 로그인을 붙여줘. 앱은 카카오·애플에서 받은 토큰을 서버에 보내고, 서버는 그 토큰을 카카오·애플에 다시 확인한 뒤 우리 서비스의 토큰(짧은 것 하나, 긴 갱신용 하나)을 발급해줘. 앱은 토큰을 폰의 안전 저장소에 두고, 짧은 토큰이 만료되면 갱신용 토큰으로 자동으로 다시 받아오게 해줘. 카카오 개발자 사이트에서 내가 해야 할 설정은 순서대로 알려줘.
```

**AI에게**

```text
앱에 카카오·애플 로그인과 서버를 붙였어. 한국 법 기준으로 가입 화면에 받아야 할 동의(필수·선택 구분, 마케팅 수신, 만 14세 미만)와 이용약관에 들어가야 할 항목을 정리해줘. 그리고 지금 개인정보 처리방침에서 바꿔야 할 곳(새로 모으는 정보, 맡기는 외부 서비스와 그 서비스가 데이터를 두는 나라)과 앱스토어·구글 개인정보 설문에서 바꿀 답을 표로 보여줘. 법 조항은 확인할 수 있는 출처를 같이 적어줘.
```

## 기본 4-4. 운영 서버 만들기: EC2에 서버 올리기

**터미널**

```bash
sudo growpart /dev/nvme0n1 1
sudo xfs_growfs -d /
```

**AI에게** · 디스크가 찼을 때.

```text
운영 서버 디스크가 얼마나 찼는지 확인해줘. 무엇이 용량을 많이 쓰는지 폴더별로 알려줘. 지워도 되는 것(오래된 로그, 빌드 파일)과 지우면 안 되는 것(데이터베이스 파일)을 나눠서 알려주고, 지우기 전에 나에게 먼저 물어봐.
```

**AI에게**

```text
EBS 볼륨을 콘솔에서 40GB로 늘렸어. 서버 안에서 늘어난 공간을 쓰게 해줘. 디스크 이름과 파일 시스템 종류부터 확인하고, 명령마다 무슨 일을 하는지 한 줄씩 설명해줘.
```

**AI에게** · 운영 서버에 서버 설치하기.

```text
EC2 인스턴스를 하나 만들었어. 주소는 [IP], 키 파일은 [경로]. 여기에 방금 만든 서버를 올리고 실행해줘. 데이터베이스도 같은 컴퓨터에 설치해줘. 비밀번호 같은 값은 코드에 적지 말고 따로 둬.
```

**AI에게**

```text
운영 서버 안에서 서버가 떠 있는지 확인해줘. 서버 컴퓨터 안에서 서버 프로그램에 요청을 하나 보내서 답이 오는지 보면 돼.
```

**AI에게** · git과 deploy key.

```text
EC2 인스턴스에 git을 설치하고, 깃허브의 서버 저장소를 받을 수 있게 읽기 전용 deploy key를 만들어줘. 공개 키만 화면에 보여주고, 깃허브의 어느 화면에 어떻게 붙여 넣는지 순서대로 알려줘. 내가 등록했다고 말하면 코드를 받아서 폴더가 생겼는지 확인해줘.
```

**터미널**

```bash
sudo dnf install -y https://dev.mysql.com/get/mysql80-community-release-el9-1.noarch.rpm
sudo dnf install -y mysql-community-server
sudo systemctl enable --now mysqld
sudo grep 'temporary password' /var/log/mysqld.log
```

**AI에게** · 운영 서버에 MySQL 설치.

```text
운영 서버(ssh myapp-prod)에 MySQL 8.0을 설치해줘. 서버 컴퓨터를 다시 켜도 자동으로 켜지게 하고, 앱 서버가 쓸 데이터베이스(myapp)와 계정(myapp, localhost에서만 접속)을 만들어줘. 3306번 포트는 밖에서 접속하지 못하게 둬. root와 myapp의 비밀번호는 네가 정하거나 화면에 출력하지 말고, 내가 직접 입력할 차례가 되면 알려줘. 다 되면 로컬에서 만든 표를 운영에도 똑같이 만들어줘.
```

**터미널**

```bash
ssh myapp-prod
mysql -u myapp -p myapp
```

**파일**

```
Host myapp-prod
  HostName 203.0.113.10
  User ec2-user
  IdentityFile ~/.ssh/myapp-prod.pem
```

**AI에게** · 접속 정보 저장하기.

```text
EC2 접속 키 파일이 [경로]에 있어. 이 파일을 ~/.ssh 폴더로 옮기고 나만 읽을 수 있게 권한을 바꿔줘. 그리고 ssh myapp-prod만 쳐도 접속되게 ~/.ssh/config에 등록해줘. 서버 주소는 [탄력적 IP], 사용자는 ec2-user야. 키 파일의 내용은 열어 보지 마. 다 되면 접속이 되는지 확인해줘.
```

**터미널**

```bash
ssh myapp-prod
cd myapp-server
git pull
./gradlew build
ps -ef | grep java
kill [번호]
nohup java -jar -Dspring.profiles.active=prod build/libs/myapp-server.jar > app.log 2>&1 &
tail -f app.log
```

**AI에게**

```text
서버 코드를 고쳤어. 운영 서버에 접속해서 새 코드 받고, 빌드하고, 돌고 있는 서버 끄고, 새 걸로 켜줘. 로그에 오류 없는지까지 확인해줘.
```

**AI에게** · 배포 전에.

```text
이번 기능에 데이터베이스 표 변경이 있어? 있으면 운영 DB에 실행할 명령문만 따로 뽑아줘. 옛 서버가 새 표 위에서도 문제없이 도는지, 지우거나 이름을 바꾸는 명령이 들어 있는지도 같이 알려줘.
```

**AI에게** · 오류 줄을 붙일 때.

```text
서버 로그에 이런 ERROR가 찍혔어. [줄 붙여넣기] 무슨 뜻인지, 사용자에게 영향이 있는지, 고쳐야 하는지 알려줘. 확실하지 않은 부분은 추측이라고 말해줘.
```

**AI에게** · 막혔을 때.

```text
서버에 접속이 안 돼. 터미널에 이렇게 떠. [붙여넣기] 접속 허용 설정 문제인지 키 파일 문제인지 봐줘.
```

**AI에게** · 운영 데이터 확인.

```text
운영 데이터베이스에서 지난 7일 동안 가입한 사람 수와, 그중 회원을 한 명 이상 등록한 사람 수를 보고 싶어. 너는 운영 DB에 직접 접속하지 말고, 내가 DataGrip에서 실행할 SELECT 문만 써줘. 결과는 한 칸에 JSON 하나로 나오게.
```

## 기본 4-5. 주소 붙이기: 도메인과 HTTPS

**AI에게**

```text
도메인 [이름]을 Route 53에서 샀어. api.[이름]이 내 EC2를 가리키게 해주고 HTTPS도 붙여줘. 내가 콘솔에서 눌러야 하는 게 있으면 알려줘.
```

**AI에게**

```text
앱의 서버 주소를 https://api.[이름]으로 바꿔줘. 그리고 앱에서 회원을 하나 등록해서 운영 서버에 저장되는지 확인해줘.
```

**파일**

```
server {
    server_name api.myfirstapp.com;
    location / {
        proxy_pass http://localhost:8080;
    }
}
```

**AI에게** · nginx와 Let's Encrypt로.

```text
운영 서버에 nginx를 설치하고 api.[이름]으로 들어온 요청을 8080번 포트의 서버 프로그램으로 넘기게 설정해줘. Let's Encrypt 인증서를 certbot으로 받아서 HTTPS를 붙이고, http로 들어온 요청은 https로 돌려보내줘. 인증서가 자동으로 갱신되는지도 확인해줘. 메일 주소 입력이나 약관 동의처럼 내가 해야 하는 단계가 나오면 멈추고 알려줘.
```

**AI에게** · 로드밸런서로.

```text
AWS 콘솔에서 로드밸런서(ALB)에 ACM 인증서를 붙여서 api.[이름]에 HTTPS를 붙이려고 해. 인증서 요청, 대상 그룹, 로드밸런서, Route 53 레코드, 보안 그룹까지 내가 누를 순서를 하나씩 알려줘. 단계마다 내가 화면을 캡처해서 보여줄 테니 맞게 했는지 확인해줘.
```

**AI에게**

```text
Resend로 mail.[이름] 주소에서 메일을 보내려고 해. Resend가 알려 준 기록을 Route 53의 어느 칸에 어떻게 넣는지 화면 기준으로 알려줘. [Resend 화면 캡처]
```

## 기본 4-6. 백업 켜기: 사고 전에

**AI에게**

```text
AWS Backup으로 이 EC2를 매일 백업하고 7일 보관하게 설정하려고 해. 콘솔에서 뭘 눌러야 하는지 순서대로 알려줘.
```

**AI에게** · 복원까지 한 번.

```text
어제 만들어진 백업으로 새 인스턴스를 하나 복원해줘. 복원한 인스턴스는 바깥으로 나가는 연결을 전부 막은 보안 그룹에 넣어서, 그 안의 서버가 켜져도 알림이나 메일이 실제 사용자에게 나가지 않게 해줘. SSH로 들어가서 데이터베이스가 뜨는지, 어제 데이터(회원 수, 수업 수)가 들어 있는지 확인하고, 끝나면 복원한 인스턴스는 종료해줘. 원래 서버는 건드리지 마.
```

## 기본 4-7. 시크릿 키 다루기: .env, .gitignore, 그리고 1Password

**파일**

```
.env*.local
*.p8
*.p12
*.pem
keystore.properties
```

**파일**

```
개발용  http://localhost:8080
운영용  https://api.wonynote.com
```

**파일**

```
WONY_APP_ENV=development
```

**AI에게** · 로컬과 운영 나누기.

```text
앱이 개발할 때는 로컬 서버(http://localhost:8080)로, 스토어에 올린 앱은 운영 서버(https://api.[이름])로 요청을 보내게 해줘. 내 맥에만 있는 .env.local 파일로 개발용을 켜고, 이 파일은 깃허브에 올라가지 않게 해줘. 스토어용 빌드는 이 파일이 있어도 항상 운영 서버를 쓰게 고정해줘. 지금 앱이 어느 서버를 보고 있는지 확인하는 방법도 알려줘.
```

**AI에게**

```text
이 프로젝트에서 시크릿 키(비밀번호, API 키, 인증서, 키 파일)가 들어 있는 파일을 전부 찾아줘. 코드 안에 직접 적힌 것도 포함해서. 그 파일들이 .gitignore에 들어 있는지, 이미 깃허브에 올라간 적은 없는지 확인해줘.
```

**AI에게**

```text
코드 안에 직접 적힌 시크릿 키는 환경 변수나 설정 파일로 빼줘. 운영 서버에서는 AWS Secrets Manager에서 읽게 해줘.
```

**파일**

```
username: myapp
password: 여기에-실제-비밀번호
```

**파일**

```
username: ${db.username}
password: ${db.password}
```

**AI에게** · Secrets Manager로 옮기기.

```text
운영 서버의 시크릿 키(DB 비밀번호, 로그인 토큰 서명 키, AI 키)를 AWS Secrets Manager의 myapp/prod에서 읽게 바꿔줘. 설정 파일에는 값 대신 이름만 남기고, 내 맥에서는 홈 폴더의 설정 파일에서 읽게 해줘. EC2 인스턴스에 붙일 IAM 역할은 myapp/prod 하나만 읽을 수 있게 정책을 써줘. 값은 내가 콘솔에서 직접 넣을 테니 너는 넣어야 할 이름 목록만 알려줘.
```

**AI에게** · 막혔을 때.

```text
이 프로젝트에서 잃어버리면 복구가 안 되는 파일이 뭐야? 파일별로 왜 그런지, 잃으면 무슨 일이 생기는지 알려줘.
```

**AI에게**

```text
이 서버의 데이터베이스에서 개인정보가 들어가는 컬럼을 전부 찾아줘. 그중 암호화해야 할 컬럼과 이유, 암호화하면 못 하게 되는 일(검색·정렬)을 표로 정리해줘.
```

## 기본 4-8. 알아둘 공격 네 가지, 그리고 내보내기 전 검토

**파일**

```
SELECT * FROM trainees WHERE trainees_name = '[입력한 이름]';
```

**파일**

```
SELECT * FROM trainees WHERE trainees_name = '' OR '1'='1';
```

**파일**

```
SELECT * FROM trainees WHERE trainees_name = :name
```

**AI에게** · 서버 쪽.

```text
이번에 바뀐 서버 코드를 보안 관점에서 검토해줘. 볼 것: ①시크릿 키가 코드나 로그에 적혔는지 ②사용자 입력이 데이터베이스 명령에 그대로 붙는 데가 있는지 ③앱이 보낸 번호(회원·수업·수강권)의 데이터가 요청한 사용자의 것인지 서버가 확인하는지 ④횟수 제한 없이 열린 API가 있는지. 심각한 것부터 순서대로, 고치는 방법과 함께.
```

**AI에게** · 앱 쪽.

```text
앱 코드를 보안 관점에서 검토해줘. 볼 것: ①로그인 토큰을 어디에 저장하는지(일반 저장소면 안전 저장소로) ②서버 시크릿 키가 앱에 들어 있는지 ③출시용 빌드에 디버그 로그가 남는지 ④화면에 찍히는 개인정보가 로그에 남는지.
```

**AI에게** · 서버 붙이기를 체크리스트로.

```text
내 앱에 서버를 붙여서 운영 서버에 올리는 데까지 필요한 일을 처음부터 끝까지 체크리스트로 만들어서 아티팩트로 보여줘. 아래 순서로 하고, 줄마다 적힌 것을 빠뜨리지 마.

1. AWS 계정: 가입, 리전은 서울, MFA 켜기, 예산(Budgets) 알림
2. 로컬 서버: Docker Desktop으로 MySQL 띄우기(볼륨 붙이기), 자바와 스프링 부트로 서버 프로젝트 만들기, 표와 API 만들기, DataGrip으로 데이터 확인
3. 로그인: 카카오 로그인과 애플 로그인, 액세스 토큰과 리프레시 토큰, 약관 동의 화면
4. 운영 서버: EC2 인스턴스 만들기(키 페어, 보안 그룹, 탄력적 IP, 종료 방지), deploy key로 코드 받기, MySQL 설치, 빌드하고 실행
5. 주소: Route 53에서 도메인을 사고 api 주소 연결, HTTPS 붙이기(nginx와 Let's Encrypt, 또는 ACM 인증서와 로드밸런서. 어느 쪽이 내 상황에 맞는지도 알려줘)
6. 백업: AWS Backup으로 매일 백업, 복원 한 번 해보기
7. 시크릿 키: .env와 .gitignore 확인, 운영 서버의 값은 Secrets Manager로 옮기고 EC2에 IAM 역할 붙이기, 키 파일은 비밀번호 관리자에
8. 내보내기 전 보안 검토: 시크릿 키, 입력 바인딩, 남의 번호(IDOR), 횟수 제한

단계마다 내가 직접 해야 하는 일과 네가 할 수 있는 일을 나눠 적고, 내가 누를 화면은 메뉴 이름까지 적어줘. 돈이 드는 단계에는 얼마쯤 드는지, 기다려야 하는 단계에는 얼마나 걸리는지도 적어줘. 만든 다음에는 첫 단계부터 하나씩 같이 진행하자. 한 단계가 끝나면 제대로 됐는지 확인하고 체크한 뒤에 다음으로 넘어가줘. 가입, 로그인, 결제는 내가 할게. 지우거나 되돌릴 수 없는 버튼 앞에서는 멈추고 나한테 먼저 물어봐.
```

## 자동화: 배포는 명령어 하나, 표 변경은 배포 때, 사고는 알림으로

**AI에게** · 배포 스크립트 만들기.

```text
지금은 운영 서버에 접속해서 새 코드를 받고(git pull), 빌드하고, 돌고 있는 서버를 끄고, 새 서버를 켜고, 로그를 확인하는 순서를 손으로 하고 있어. 이 순서를 운영 서버에서 명령어 하나로 돌리는 배포 스크립트로 만들어줘. 8080번과 8081번 포트 중 비어 있는 쪽에 새 버전을 띄우고, 정상 응답을 확인한 뒤에 nginx가 요청을 새 포트로 보내게 바꾸고 옛 서버를 꺼줘. 새 버전이 안 뜨면 새 것만 끄고 옛 서버는 그대로 둬.
```

**파일**

```
INSERT INTO scheduler_locks (lock_name, lock_holder, expires_at)
VALUES ('trial_ending_reminder_2026-10-06', 'server-a1b2c3d4', '2026-10-06 10:10:00');
```

**AI에게** · 중복 실행 막기.

```text
무중단 배포로 서버 두 대가 잠깐 같이 떠 있어도 스케줄러가 두 번 돌지 않게 해줘. 작업을 시작하기 전에 데이터베이스에 작업 이름을 한 줄 넣고, 이미 있으면 이번 실행은 건너뛰게 해줘. 알림이나 메일은 보낸 기록을 남겨서 같은 사람에게 두 번 가지 않게 해줘.
```

**파일**

```
[Service]
Restart=always
RestartSec=10
```

**AI에게** · 저절로 다시 켜지게 하기.

```text
운영 서버의 서버 프로그램이 죽거나 서버 컴퓨터가 재부팅돼도 저절로 다시 켜지게 systemd 서비스로 등록해줘. 꺼지면 10초 뒤에 다시 켜지게 하고, 8080번과 8081번 포트의 서버를 따로 켜고 끌 수 있게 해줘. 배포 스크립트도 이 서비스로 서버를 켜고 끄게 바꿔줘. 먼저 지금 서버를 어떻게 켜고 있는지 확인하고, 운영 서버에 적용하는 순서를 보여준 다음에 진행해줘.
```

**AI에게** · 올리기 전 검사를 명령어 하나로.

```text
서버 코드를 깃허브에 올리기 전에 하는 검사를 명령어 하나(스킬)로 만들어줘. 빌드가 되는지, 테스트가 전부 통과하는지, 바뀐 코드에 시크릿 키가 적혀 있지 않은지, 보안 검토에서 심각한 문제가 없는지, 규칙서를 어긴 데가 없는지를 차례로 보고, 전부 통과했을 때만 git push해줘. 하나라도 걸리면 올리지 말고 무엇이 걸렸는지 알려줘.
```

**파일**

```
V202609271425__user_email_resend_daily_count.sql

-- 2026-09-27 온보딩 메일 하루 재발송 한도 카운터
ALTER TABLE user
    ADD COLUMN email_resend_count INT NOT NULL DEFAULT 0,
    ADD COLUMN email_resend_count_date DATE NULL;
```

**AI에게** · Flyway 붙이기.

```text
이 서버에 Flyway를 붙여줘. 앞으로 표를 바꾸는 명령은 버전 번호가 붙은 파일로 만들고, 서버가 켜질 때 아직 실행하지 않은 파일만 실행되게 해줘. 운영 데이터베이스에 이미 표가 있으면 baseline도 설정해줘. 새 컬럼은 비어 있어도 되게 만들고, 한 번 실행된 파일은 고치지 않는다는 규칙을 규칙서에 적어줘.
```

**AI에게**

```text
서버가 통째로 죽으면 나한테 알림이 오는지 확인해줘. 지금 오는 알림이 전부 서버가 직접 보내는 거라면, 서버 바깥에서 몇 분마다 상태 확인 주소를 불러보고 답이 없으면 알려주는 감시를 붙이는 방법을 알려줘.
```

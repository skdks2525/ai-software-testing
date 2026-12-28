# 0003 WebTestBench 기반 자동 평가 도구

- 날짜: 2026-12-29

WebTestBench의 조건 커버리지 및 결함 탐지 지표를 참고해 Python CLI를 독립 구현한다. prepare는 후보 대응과 검토 자료를 생성하고, score는 사람 확인 결과로 지표를 계산하며, aggregate는 점수를 취합한다. 원본 AI 결과와 교차검증 보고서는 분리한다.

가상 데이터로 단위시험을 마쳤으며 실제 DOOR 평가 데이터에서 검증하지 않았다. 의미 대응 후보는 자동 정답 판정이 아니다. [평가 도구](../../evaluation/README.md)

// Course outline: one entry per lesson. A lesson becomes playable when a file
// in lessons/ registers the same id with LESSONS.push (see README.md).
window.COURSE = [
  {level: 'Start', name: 'Start here', lessons: [
    {id: '00-start-here', title: 'Start here: plan your climb', src: '00-start-here/ (all 4 modules)'}]},
  {level: 'L0', name: 'Foundations', lessons: [
    {id: '0-prerequisites', title: 'Prerequisites', src: 'level-0-foundations/01-prerequisites.md'},
    {id: '0-setup', title: 'Setup your workspace', src: 'level-0-foundations/02-setup.md'},
    {id: '0-big-picture', title: 'The big picture', src: 'level-0-foundations/03-the-big-picture.md'}]},
  {level: 'L1', name: 'Explorer', lessons: [
    {id: 'ch01', title: 'Ch 1: Platform and architecture', src: 'level-1-explorer/ch01'},
    {id: 'ch02', title: 'Ch 2: Compute', src: 'level-1-explorer/ch02'},
    {id: 'ch03', title: 'Ch 3: Notebooks and workspace tools', src: 'level-1-explorer/ch03'},
    {id: 'ch04', title: 'Ch 4: Spark fundamentals', src: 'level-1-explorer/ch04'},
    {id: 'ch05', title: 'Ch 5: Tables, views, volumes', src: 'level-1-explorer/ch05'}]},
  {level: 'L2', name: 'Associate', lessons: [
    {id: 'ch06', title: 'Ch 6: Delta Lake', src: 'level-2-associate/ch06'},
    {id: 'ch07', title: 'Ch 7: SQL transformations', src: 'level-2-associate/ch07'},
    {id: 'ch08', title: 'Ch 8: Ingestion and streaming', src: 'level-2-associate/ch08'},
    {id: 'ch09', title: 'Ch 9: Medallion and pipelines', src: 'level-2-associate/ch09'},
    {id: 'ch10', title: 'Ch 10: Jobs and deployment', src: 'level-2-associate/ch10'},
    {id: 'ch11', title: 'Ch 11: Unity Catalog and security', src: 'level-2-associate/ch11'},
    {id: 'ch12', title: 'Ch 12: SQL, dashboards, cost', src: 'level-2-associate/ch12'},
    {id: 'ch13', title: 'Ch 13: ML and GenAI overview', src: 'level-2-associate/ch13'},
    {id: 'capstone-1', title: 'Capstone 1: Coffee Shop Pipeline', src: 'projects/capstone-1'},
    {id: 'exam-associate', title: 'Associate question bank (51/60)', src: 'exams/associate-question-bank.md'}]},
  {level: 'L3', name: 'Practitioner', lessons: [
    {id: 'ch16', title: 'Ch 16: Spark performance', src: 'level-3-practitioner/ch16'},
    {id: 'ch17', title: 'Ch 17: Delta internals', src: 'level-3-practitioner/ch17'},
    {id: 'ch18', title: 'Ch 18: Advanced streaming', src: 'level-3-practitioner/ch18'},
    {id: 'ch19', title: 'Ch 19: Data modeling patterns', src: 'level-3-practitioner/ch19'}]},
  {level: 'L4', name: 'Advanced', lessons: [
    {id: 'ch20', title: 'Ch 20: Production engineering', src: 'level-4-advanced/ch20'},
    {id: 'ch21', title: 'Ch 21: Governance at scale', src: 'level-4-advanced/ch21'},
    {id: 'ch22', title: 'Ch 22: Cost and operations', src: 'level-4-advanced/ch22'},
    {id: 'ch23', title: 'Ch 23: Architecture case studies', src: 'level-4-advanced/ch23'},
    {id: 'capstones-2-3', title: 'Capstones 2 and 3', src: 'projects/capstones-2-and-3.md'},
    {id: 'exam-professional', title: 'Professional practice exam (24/30)', src: 'exams/professional-practice-exam.md'}]}
];

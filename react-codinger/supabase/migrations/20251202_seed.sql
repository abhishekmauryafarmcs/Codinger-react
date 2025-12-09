-- Seed admin and a student
insert into users (full_name, enrollment_number, email, mobile_number, college_name, role)
values ('Administrator', 'ADMIN000', 'admin@lnct.ac.in', '0000000000', 'LNCT Group of Colleges', 'admin')
on conflict (enrollment_number) do nothing;

insert into users (full_name, enrollment_number, email, mobile_number, college_name, role)
values ('John Doe', 'LNCT2023001', 'john.doe@lnct.ac.in', '1234567890', 'LNCT Group of Colleges', 'student')
on conflict (enrollment_number) do nothing;

-- Seed problems
insert into problems (title, description, input_format, output_format, constraints, points, difficulty, category, problem_type, time_limit, memory_limit, created_at)
values
('Two Sum Problem', 'Find two indices such that numbers add to target.', 'n, array, target', 'i j', 'n <= 1000', 10, 'Easy', 'Array', 'algorithm', 1, 256, now()),
('Binary Tree Traversal', 'Implement inorder, preorder, postorder traversals.', 'Binary tree', 'Traversal order', 'height <= 100', 15, 'Medium', 'Tree', 'algorithm', 1, 256, now()),
('Fibonacci DP', 'Compute nth Fibonacci using DP.', 'Integer n', 'nth Fibonacci number', 'n <= 50', 20, 'Easy', 'Math', 'dynamic_programming', 1, 256, now());

-- Seed test cases for problems
insert into test_cases (problem_id, input, expected_output, is_visible)
select p.id, '5\n1 2 3 4 5\n9', '3 4', true from problems p where p.title = 'Two Sum Problem';
insert into test_cases (problem_id, input, expected_output, is_visible)
select p.id, '10', '55', true from problems p where p.title = 'Fibonacci DP';

-- Seed a contest created by admin
insert into contests (title, description, start_time, end_time, type, allowed_tab_switches, prevent_copy_paste, prevent_right_click, max_submissions, created_by)
select 'Programming Fundamentals', 'Introductory contest with classic problems.', now() + interval '1 day', now() + interval '2 days', 'private', 0, false, false, 5, u.id
from users u where u.enrollment_number = 'ADMIN000'
on conflict do nothing;

-- Link all problems to the contest
insert into contest_problems (contest_id, problem_id)
select c.id, p.id
from contests c
join problems p on true
where c.title = 'Programming Fundamentals'
on conflict do nothing;

-- Seed a sample submission from student
insert into submissions (user_id, problem_id, contest_id, code, language, status, submitted_at)
select u.id, p.id, c.id, 'print("OK")', 'python', 'accepted', now()
from users u, problems p, contests c
where u.enrollment_number = 'LNCT2023001'
and p.title = 'Fibonacci DP'
and c.title = 'Programming Fundamentals'
on conflict do nothing;

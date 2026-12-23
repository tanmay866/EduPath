/** An early question for each job, from the first skill in its plan, then two
    that suit anyone. A visitor starting from nothing should be able to try. */
const FIRST = {
  'MERN Developer': {
    ask: 'Which tag makes a link to another page?',
    options: ['<link>', '<a>', '<href>'],
    right: 1,
    why: 'The <a> tag makes the link, and its href says where it goes. <link> connects files such as stylesheets.',
  },
  'AI/ML Engineer': {
    ask: 'In Python, what does len([4, 8, 15]) give you?',
    options: ['3', '15', '27'],
    right: 0,
    why: 'len counts the items in a list. There are three.',
  },
  'Data Science Engineer': {
    ask: 'In Python, what does len([4, 8, 15]) give you?',
    options: ['3', '15', '27'],
    right: 0,
    why: 'len counts the items in a list. There are three.',
  },
  'DevOps Engineer': {
    ask: 'Which Linux command lists the files in a folder?',
    options: ['cd', 'ls', 'pwd'],
    right: 1,
    why: 'ls lists files. cd moves to another folder, and pwd shows which one you are in.',
  },
  'Mobile Developer': {
    ask: 'What does a loop do in a program?',
    options: ['Stops the program', 'Stores a value', 'Repeats some steps'],
    right: 2,
    why: 'A loop runs the same steps again, for example once for every message in a list.',
  },
  'Cybersecurity Engineer': {
    ask: 'What does an IP address identify?',
    options: ['A device on a network', 'A person', 'A web page'],
    right: 0,
    why: 'An IP address tells the network where to send data. One device can serve many pages and people.',
  },
};

const ANYONE = [
  {
    ask: 'You and a friend change the same project. What does Git help you do?',
    options: ['Run the project faster', 'Combine both sets of changes', 'Host it for free'],
    right: 1,
    why: 'Git records each change, so work done apart can be put together and undone if it goes wrong.',
  },
  {
    ask: 'How should a website keep your password?',
    options: ['As plain text', 'In your browser only', 'Scrambled, so nobody can read it back'],
    right: 2,
    why: 'Sites store a one-way scramble called a hash. They can check your password without ever knowing it.',
  },
];

export const questionsFor = (career) => [FIRST[career], ...ANYONE];

// Story mode, "The promise of the full moon": the same fifteen nights told as one tale, with fixed villagers, tasks and heroes.
// Read by game.js; names such as G, T, D, A, toast and goalUp belong to game.js and goal.js. The words come first, the code after them.
// It has a save of its own ('story') and never touches the ordinary run, its records or endless mode.
const TALE = { n: ['Lời hứa đêm rằm', 'The promise of the full moon'], d: ['Tiếng trống đình đã câm, bé Bi mất tích giữa đêm không trăng. Ba người, ba chương, mười lăm đêm để tìm lại một lời hứa cả làng đã quên.', 'The village drum has gone silent and Little Bi has vanished on a moonless night. Three heroes, three chapters and fifteen nights to recover a promise the whole village forgot.'] };
const CHAPTERS = [
  { from: 1, hero: 'ti', n: ['Tiếng trống câm', 'The silent drum'], d: ['Tí đi tìm bé Bi quanh Sân Đình.', 'Tí searches the Village Hall for Little Bi.'] },
  { from: 6, hero: 'man', n: ['Cây quên tên', 'The tree without a name'], d: ['Mận tìm thứ đang siết lấy Chợ Nổi.', 'Mận hunts for what is strangling the Floating Market.'] },
  { from: 11, hero: 'tu', n: ['Người gác đêm', 'The night watchman'], d: ['Bác Tư vào Rừng Tràm trả một món nợ cũ.', 'Uncle Tư enters the Cajuput Forest to settle an old debt.'] }
];
const WHO = { ti: ['Tí', 'Tí'], man: ['Mận', 'Mận'], tu: ['Bác Tư', 'Uncle Tư'], muc: ['Mực', 'Mực'], trang: ['Tiếng gọi trong rừng', 'A voice in the forest'] }; // everyone else is named in FOLK or BOSS_NAME

// One entry a night. mood: kind of night. who: the villager to rescue. task: the goal of the night.
// spots: things to find, n of them, look: art, hold: seconds to stand there, bits: a line shown for each one found.
// start, saved, half, dawn: scenes. A line is [speaker, Vietnamese, English]; '' is the narrator and '#' a title card.
const STORY = {
  1: {
    who: 'nuoc', task: ['Tìm người đã thấy bé Bi', 'Find whoever saw Little Bi'],
    start: [
      ['#', 'Chương 1: Tiếng trống câm', 'Chapter 1: The silent drum'],
      ['', 'Làng Rằm, đêm mùng một. Trời không trăng, và trống đình không kêu.', 'Rằm village, the first night of the month. There is no moon, and the village drum makes no sound.'],
      ['ti', 'Bi ơi! Bi! Khuya rồi em chạy đi đâu vậy?', 'Bi! Bi! Where did you run off to at this hour?'],
      ['muc', 'Gâu! Gâu gâu!', 'Woof! Woof woof!'],
      ['ti', 'Dép của Bi rớt giữa sân. Khoan, cái gì sáng sáng ngoài kia? Ma trơi!', 'That is Bi\'s sandal, in the middle of the yard. Wait, what is glowing out there? Ghost flames!'],
      ['tu', 'Tí! Vô nhà mau! Trống câm rồi, tụi nó không còn sợ gì nữa đâu.', 'Tí! Get inside! The drum is dead, there is nothing left for them to fear.'],
      ['ti', 'Bi còn ở ngoài đó, bác Tư. Con không vô.', 'Bi is still out there, Uncle Tư. I am not going in.']],
    saved: [
      ['nuoc', 'Bà thấy rồi! Một ông già cao lêu nghêu, vác cái bị to. Ổng bồng bé Bi đi mất!', 'I saw it! A tall, crooked old man with a huge sack. He carried Little Bi away!'],
      ['ti', 'Ông Ba Bị? Đó là chuyện người lớn hù con nít mà!', 'The Sack Man? But that is just a story to scare children!']],
    dawn: [
      ['tu', 'Qua được một đêm. Trăng còn tròn dần tới rằm, mà trăng càng tròn thì tụi nó càng đông.', 'One night down. The moon keeps growing until the fifteenth, and the fuller it gets, the more of them come.'],
      ['ti', 'Vậy con có mười bốn đêm để đem Bi về.', 'Then I have fourteen nights to bring Bi home.']]
  },
  2: {
    who: 'trong', task: ['Cứu ông trùm trống', 'Rescue the drum master'],
    start: [
      ['ti', 'Con đánh thử rồi. Mỗi đêm trống gượng được đúng một tiếng, rồi tắt.', 'I tried the drum. It manages a single beat each night, then dies.'],
      ['nuoc', 'Hỏi ông trùm trống đó con. Mà từ chiều tới giờ không ai thấy ổng.', 'Ask the drum master, dear. Only, nobody has seen him since the afternoon.']],
    saved: [
      ['trong', 'Trống rách từ ba năm trước. Tui vá tạm rồi giấu luôn. Có một người biết, mà người đó dặn tui đừng nói.', 'The drum tore three years ago. I patched it and kept quiet. One other person knew, and they told me to say nothing.'],
      ['ti', 'Ai vậy bác?', 'Who was it?'],
      ['trong', 'Thôi, để người ta tự nói. Tui giữ cho trống kêu thêm được vài tiếng, con cứ đi tìm em.', 'Let them tell you themselves. I can coax a few more beats out of it. You go and find Bi.']],
    dawn: [
      ['trong', 'Ngày xưa rằm nào làng cũng đánh ba hồi trống, thắp đèn, thắp nhang. Ông nội tui nói đó là một lời hứa.', 'Every full moon the village used to beat the drum three times and light lanterns and incense. My grandfather called it a promise.'],
      ['ti', 'Hứa với ai?', 'A promise to whom?'],
      ['trong', 'Ổng chưa kịp kể. Mà cũng không ai hỏi.', 'He never got to tell me. And nobody ever asked.']]
  },
  3: {
    mood: 'suong', who: 'ren', task: ['Lần theo 4 vỏ ốc bé Bi rải dọc đường', 'Follow the 4 shells Little Bi dropped along the way'],
    spots: { n: 4, look: 'oc', bits: [['Vỏ ốc của Bi! Em ấy đi hướng này.', 'One of Bi\'s shells! They came this way.'], ['Dấu chân to bên cạnh. Bước rất chậm.', 'Big footprints beside it. Very slow steps.'], ['Chỗ này có lót lá chuối, như cho ai nằm ngủ.', 'Banana leaves laid out here, as if for someone to sleep on.'], ['Vỏ ốc cuối cùng, ngay trước đình.', 'The last shell, right in front of the hall.']] },
    start: [
      ['ti', 'Sương dày quá. Nhưng đi đâu Bi cũng rải vỏ ốc cho khỏi lạc đường về.', 'The fog is so thick. But wherever Bi goes, shells get dropped to mark the way home.'],
      ['muc', 'Gâu!', 'Woof!'],
      ['ti', 'Giỏi lắm Mực, đánh hơi đi!', 'Good dog, Mực. Go on, sniff them out!']],
    saved: [
      ['ren', 'Tao thấy ổng đi ngang lò rèn. Lạ lắm nghe, ổng lùa ma trơi vô bị rồi cột miệng lại.', 'I saw him pass the forge. Strangest thing: he was herding ghost flames into his sack and tying it shut.'],
      ['ti', 'Ổng bắt ma? Vậy ổng bắt Bi làm gì?', 'He catches ghosts? Then what does he want with Bi?']],
    dawn: [
      ['ti', 'Dấu vỏ ốc đi một vòng quanh làng rồi về lại đình. Giống như ổng đang đi tuần.', 'The shells make a full circle around the village and back to the hall. As if he were on patrol.'],
      ['tu', '...', '...'],
      ['ti', 'Bác Tư? Bác biết gì phải không?', 'Uncle Tư? You know something, don\'t you?'],
      ['tu', 'Đi tìm thầy đồ đi con. Sổ làng thầy giữ.', 'Go and find the old scholar. He keeps the village book.']]
  },
  4: {
    mood: 'mau', who: 'do', task: ['Nhặt lại 3 trang sổ làng bị xé', 'Recover 3 torn pages of the village book'],
    spots: { n: 3, look: 'bua', bits: [['Trang 1: "Làng ta có ba người gác trăng."', 'Page 1: "Our village has three keepers of the moon."'], ['Trang 2: "Người thứ nhất giữ trẻ con và những hồn ma đi lạc."', 'Page 2: "The first watches over children and lost ghosts."'], ['Trang 3: "Rằm nào cũng gọi tên họ. Đừng để ai quên."', 'Page 3: "Call their names every full moon. Let no one forget."']] },
    start: [
      ['', 'Trăng đỏ như than. Trang giấy cũ bay khắp sân.', 'The moon glows red as embers. Old pages blow across the yard.'],
      ['ti', 'Sổ làng bị xé rồi! Con ma nào lại đi xé sách?', 'The village book is torn apart! What kind of ghost rips up a book?']],
    saved: [
      ['do', 'Tụi nó xé sổ vì trong đó có tên. Thần mà không ai nhớ tên thì lâu ngày hóa thành ma, con à.', 'They tore the book because it holds names. A guardian whose name is forgotten slowly turns into a monster, child.']],
    dawn: [
      ['do', 'Ba người gác trăng. Một người giữ trẻ con. Một người giữ rễ, giữ nước. Một người giữ tiếng trống.', 'Three keepers of the moon. One guards the children. One guards the roots and the water. One guards the drum.'],
      ['ti', 'Gác trăng để làm gì hả thầy?', 'What do they guard the moon from, sir?'],
      ['do', 'Trang đó mất rồi. Nhưng người giữ trẻ con thì thầy đoán được: ba bị, chín quai, mười hai con mắt.', 'That page is gone. But I can guess who guards the children: three sacks, nine straps and twelve eyes.'],
      ['ti', 'Ông Ba Bị!', 'The Sack Man!']]
  },
  5: {
    task: ['Hạ Ông Ba Bị, tìm bé Bi', 'Beat the Sack Man and find Little Bi'],
    start: [
      ['babi', 'Ba bị... chín quai... mười hai con mắt...', 'Three sacks... nine straps... twelve eyes...'],
      ['ti', 'Trả Bi lại cho tôi!', 'Give Bi back!'],
      ['babi', 'Trăng sắp sáng. Đứa nào còn thức... phải vô bị hết.', 'The moon is rising. Any child still awake... must go into the sack.']],
    half: [
      ['babi', 'Ngủ đi... nằm im... đừng để nó nghe tiếng...', 'Sleep now... lie still... do not let it hear you...'],
      ['ti', 'Nó? Nó nào?', 'It? Who is "it"?']],
    dawn: [
      ['', 'Cái bị lớn nhất bung ra. Trong đó không có xương, chỉ có chiếu, gối, và sáu đứa nhỏ đang ngáp.', 'The largest sack falls open. There are no bones inside, only mats, pillows and six yawning children.'],
      ['be', 'Anh Tí? Sao anh la lớn vậy, tụi em đang ngủ mà.', 'Tí? Why are you shouting? We were asleep.'],
      ['babi', 'Đủ không? Để ta đếm. Sáu đứa. Mười hai con mắt. Còn đủ.', 'Are they all here? Let me count. Six children. Twelve eyes. All here.'],
      ['ti', 'Mười hai con mắt... là mắt của tụi nhỏ. Ông giấu tụi nó để bảo vệ!', 'Twelve eyes... they are the children\'s eyes. You were hiding them to keep them safe!'],
      ['babi', 'Lâu quá không ai gọi tên, ta quên mình là ai. Chỉ còn nhớ phải giấu con nít, vì Chằn Tinh sắp dậy.', 'No one called my name for so long that I forgot who I was. I only knew to hide the children, because the Ogre King is waking.'],
      ['babi', 'Nó muốn nuốt trăng rằm. Rễ cây ngoài Chợ Nổi đang nhốt nó, mà rễ sắp buông rồi. Đi mau.', 'It wants to swallow the full moon. The roots at the Floating Market hold it down, and they are letting go. Hurry.']]
  },
  6: {
    who: 'chai', task: ['Cứu bác chài', 'Rescue the fisherman'],
    start: [
      ['#', 'Chương 2: Cây quên tên', 'Chapter 2: The tree without a name'],
      ['', 'Chợ Nổi. Mận chèo đò ở đây từ nhỏ, chưa bao giờ thấy nước đứng im như đêm nay.', 'The Floating Market. Mận has rowed here since childhood and has never seen the water lie so still.'],
      ['ti', 'Chị Mận, em phải ở lại canh Bi với mấy đứa nhỏ. Chị cầm hết đồ của em đi.', 'Mận, I have to stay and guard Bi and the others. Take everything I have.'],
      ['man', 'Đưa đây. Chợ này chị thuộc từng tấm ván.', 'Hand it over. I know every plank of this market.']],
    saved: [
      ['chai', 'Có cái gì dưới bến kéo ghe xuống! Không phải ma da đâu, ma da cũng đang bỏ chạy.', 'Something under the dock is dragging boats down! It is not the water ghosts. Even they are running from it.'],
      ['man', 'Vậy là cái gì?', 'Then what is it?'],
      ['chai', 'Rễ cây. Rễ to bằng cột đình.', 'Roots. As thick as temple pillars.']],
    dawn: [
      ['man', 'Rễ quấn từ dưới bến lên tới sàn chợ. Vậy cây ở đâu?', 'Roots from the dock right up to the market floor. So where is the tree?'],
      ['chai', 'Cô đang đứng trên nó đó. Cả cái chợ này đóng bằng gỗ của một cây thôi.', 'You are standing on it. This whole market was built from the wood of a single tree.']]
  },
  7: {
    mood: 'suong', who: 'phao', task: ['Thắp lại 5 ngọn đèn cho ghe về bến', 'Relight 5 lanterns to guide the boats home'],
    spots: { n: 5, look: 'long', hold: 1.2, bits: [['Một ngọn sáng. Có tiếng mái chèo ngoài sương.', 'One is lit. Oars splash somewhere in the fog.'], ['Hai ngọn. Có người gọi: "Thấy đèn rồi!"', 'Two. Someone calls out: "I see a light!"'], ['Ba ngọn. Rễ cây dưới sàn khẽ rút lại.', 'Three. The roots beneath the deck draw back a little.'], ['Bốn ngọn. Nước bắt đầu chảy.', 'Four. The water begins to move.'], ['Đủ năm ngọn. Ghe về tới bến!', 'All five. The boats are home!']] },
    start: [
      ['chai', 'Mười mấy chiếc ghe còn kẹt ngoài sương. Đèn tắt hết, không ai biết đường về.', 'A dozen boats are stuck out in the fog. Every lantern is out and no one can find the way back.'],
      ['man', 'Vậy con thắp lại từng ngọn.', 'Then I will light them again, one by one.']],
    saved: [
      ['phao', 'Cảm ơn em! Chị giữ thùng pháo này ba năm rồi, chờ một đêm rằm cho ra rằm.', 'Thank you! I have kept this crate of firecrackers for three years, waiting for a proper full moon festival.']],
    dawn: [
      ['man', 'Đèn vừa sáng là rễ rút lại, nhường đường cho ghe. Cái cây đó không ghét mình.', 'As soon as the lanterns were lit, the roots pulled back to let the boats through. That tree does not hate us.'],
      ['phao', 'Vậy sao nó siết cái chợ?', 'Then why is it strangling the market?'],
      ['man', 'Em nghĩ là nó đau.', 'I think it is in pain.']]
  },
  8: {
    mood: 'mua', who: 'thuoc', task: ['Cứu bà lang', 'Rescue the herbalist'],
    start: [
      ['man', 'Mưa mà nước lại chát, lại đỏ. Bà lang chắc biết. Bà đi hái thuốc dưới bến từ chập tối.', 'The rain tastes bitter and the water runs red. The herbalist would know why. She went to gather herbs by the dock at dusk.']],
    saved: [
      ['thuoc', 'Con nếm thử coi. Đây không phải nước, là nhựa cây. Cái cây đang chảy máu.', 'Taste it. This is not water, it is sap. The tree is bleeding.']],
    dawn: [
      ['thuoc', 'Ngày xưa ai xin một cành thì trồng trả một cây, thắp một nén nhang. Sau này người ta chỉ còn chặt.', 'Long ago, whoever took a branch planted a tree in return and lit some incense. Later, people only cut.'],
      ['man', 'Không ai xin lỗi nó một câu sao bà?', 'And nobody ever said sorry?'],
      ['thuoc', 'Con là người đầu tiên nghĩ tới chuyện đó.', 'You are the first to think of it.']]
  },
  9: {
    task: ['Thắp nhang xin lỗi ở 4 gốc rễ', 'Light incense at 4 roots to say sorry'],
    spots: { n: 4, look: 'nhang', hold: 2.4, bits: [['Khói nhang bay thẳng, rễ thôi run.', 'The smoke rises straight up and the root stops trembling.'], ['Dưới lớp vỏ có vết rìu cũ, đếm không hết.', 'Old axe marks under the bark, too many to count.'], ['Còn đây là vết răng. Răng này không phải của người.', 'And these are tooth marks. No human has teeth like that.'], ['Có tiếng thở dài dưới sàn gỗ.', 'A long sigh comes from beneath the floorboards.']] },
    start: [
      ['thuoc', 'Bốn gốc rễ lớn ở bốn phía chợ. Thắp nhang thì phải đứng yên một chút cho nhang bén.', 'Four great roots, one on each side of the market. Stand still a moment so the incense can catch.'],
      ['man', 'Con làm được. Bà lùi ra sau đi.', 'I can do that. Stay behind me.']],
    dawn: [
      ['moc', 'Ai... thắp nhang đó? Lâu quá... không ai thắp...', 'Who... lit that incense? It has been... so long...'],
      ['man', 'Con là Mận. Con xin lỗi. Ông tên gì?', 'I am Mận. I am sorry. What is your name?'],
      ['moc', 'Ta... không nhớ. Có cái gì dưới kia đang gặm chân ta. Đau quá... Mai trăng sáng... đừng tới gần ta...', 'I... cannot remember. Something down there is gnawing at my feet. It hurts... When the moon shines tomorrow... stay away from me...']]
  },
  10: {
    task: ['Làm Mộc Tinh tỉnh lại', 'Bring the Tree Demon back to its senses'],
    start: [
      ['moc', 'GỖ CỦA TA! TRẢ GỖ LẠI CHO TA!', 'MY WOOD! GIVE ME BACK MY WOOD!'],
      ['man', 'Con không tới để chặt. Con tới để ông thôi đau!', 'I did not come to cut you. I came to stop the pain!']],
    half: [
      ['moc', 'Nó cắn... từ dưới rừng... nó cắn lên tới đây...', 'It bites... from under the forest... it has bitten its way up here...'],
      ['man', 'Ráng lên ông ơi, sắp xong rồi!', 'Hold on, it is almost over!']],
    dawn: [
      ['thuoc', 'Con ơi, trong sổ của thầy đồ có ghi! Cây bần già che ghe qua bão. Người ta gọi là Cụ Bần.', 'Child, it is in the scholar\'s book! An old mangrove that sheltered boats from storms. People called it Grandfather Bần.'],
      ['man', 'Cụ Bần! Tên của cụ là Cụ Bần!', 'Grandfather Bần! That is your name!'],
      ['moc', 'Cụ Bần... Phải rồi. Hồi đó đom đóm đậu đầy trên tóc ta.', 'Grandfather Bần... Yes. Fireflies used to fill my hair.'],
      ['moc', 'Cầm khúc lõi này về làm dùi trống. Rễ ta đứt gần hết rồi, chỉ giữ Chằn Tinh được thêm năm đêm.', 'Take this piece of my heartwood and carve a drumstick from it. My roots are nearly gone. I can hold the Ogre King for five more nights.'],
      ['man', 'Năm đêm nữa là đúng rằm.', 'Five more nights. That is the full moon.']]
  },
  11: {
    who: 'san', task: ['Cứu anh thợ săn', 'Rescue the hunter'],
    start: [
      ['#', 'Chương 3: Người gác đêm', 'Chapter 3: The night watchman'],
      ['', 'Rừng Tràm. Bác Tư gõ mõ gác đêm cho làng bốn mươi năm, nhưng ba năm nay chưa bước chân vào đây.', 'The Cajuput Forest. Uncle Tư has been the village night watchman for forty years, yet for three years he has not set foot here.'],
      ['tu', 'Khúc này để bác đi. Mận, đưa đồ cho bác.', 'This part is mine to walk. Mận, give me the gear.'],
      ['man', 'Bác Tư, sao bác sợ khu rừng này vậy?', 'Uncle Tư, why does this forest frighten you?'],
      ['tu', 'Đi đã. Rồi bác kể.', 'Let us get going. I will tell you later.']],
    saved: [
      ['san', 'Tui rình con cọp tinh cả tuần. Nó không đi săn đâu bác, nó đang chạy trốn. Cả bầy ma cũng vậy.', 'I have tracked the tiger spirit for a week. It is not hunting, it is running away. So are all the ghosts.'],
      ['tu', 'Hèn chi tụi nó tràn về làng. Tụi nó sợ thứ ở dưới kia.', 'So that is why they flood into the village. They fear what lies below.']],
    dawn: [
      ['san', 'Trong rừng có mấy cột mốc cũ. Đèn trên cột tắt hết rồi, ai đi vô cũng lạc.', 'There are old marker posts in the forest. Their lamps are out, and everyone who goes in gets lost.'],
      ['tu', 'Năm cột. Bác biết từng cột một.', 'Five posts. I know every one of them.']]
  },
  12: {
    mood: 'suong', task: ['Thắp lại 5 cột mốc của người gác đêm', 'Relight the watchman\'s 5 marker posts'],
    spots: { n: 5, look: 'long', hold: 1.6, bits: [['Cột thứ nhất. Có khắc chữ: "Còn đèn là còn đường về."', 'The first post. Words are carved in it: "While there is light, there is a way home."'], ['Cột thứ hai. Khắc tên ông nội của bác Tư.', 'The second post bears the name of Uncle Tư\'s grandfather.'], ['Cột thứ ba. Khắc tên cha của bác Tư.', 'The third post bears the name of Uncle Tư\'s father.'], ['Cột thứ tư. Khắc: "Người gác thứ ba, giữ tiếng trống."', 'The fourth post reads: "The third keeper, who guards the drum."'], ['Cột thứ năm. Khắc tên của bác Tư.', 'The fifth post bears the name of Uncle Tư himself.']] },
    start: [
      ['tu', 'Cha bác dựng mấy cột mốc này. Hồi nhỏ đêm nào bác cũng theo ổng đi thắp đèn.', 'My father put up these posts. When I was small, I went with him every night to light them.'],
      ['san', 'Sương lên rồi. Bác cứ theo mũi tên vàng mà đi.', 'The fog is rising. Follow the yellow arrow.']],
    dawn: [
      ['san', 'Cột cuối cùng khắc tên bác. Bác là người gác trăng thứ ba?', 'The last post has your name on it. You are the third keeper of the moon?'],
      ['tu', 'Ừ. Đáng lẽ là vậy.', 'Yes. I was supposed to be.']]
  },
  13: {
    mood: 'mau', task: ['Thắp nhang ở 3 ngôi mộ người gác xưa', 'Light incense at 3 graves of past keepers'],
    spots: { n: 3, look: 'nhang', hold: 3, bits: [['"Ông nội, con tới trễ."', '"Grandfather, I am late."'], ['"Các bác, các chú, cháu xin lỗi."', '"Uncles, all of you, forgive me."'], ['"Cha. Con về gác đây."', '"Father. I am back on watch."']] },
    start: [
      ['trang', 'Tư ơi... sao ba năm rồi không nghe tiếng trống... hả Tư...', 'Tư... why has the drum been silent for three years... Tư...'],
      ['tu', 'Cha? Không phải. Quỷ nhập tràng, mày đừng có mượn giọng cha tao!', 'Father? No. Corpse demon, do not dare borrow my father\'s voice!'],
      ['tu', 'Nhưng nó hỏi đúng. Phải ra mộ thắp cho mấy ổng nén nhang đã.', 'And yet it asked the right question. First I must light incense at their graves.']],
    dawn: [
      ['tu', 'Ba năm trước mất mùa, trống rách, làng không đủ tiền thay da. Bác biểu ông trùm giấu đi. Bác nói chuyện cũ, ai mà còn nhớ.', 'Three years ago the harvest failed and the drum tore. The village could not afford a new skin. I told the drum master to hide it. I said, who still remembers those old tales?'],
      ['tu', 'Chính bác bỏ gác. Bé Bi, Cụ Bần, Ông Ba Bị, cả làng này khổ là tại bác.', 'I am the one who left my post. Little Bi, Grandfather Bần, the Sack Man, the whole village suffered because of me.'],
      ['ti', 'Bác không phải người duy nhất quên. Cả làng đều quên, cả con nữa.', 'You are not the only one who forgot. The whole village did. So did I.'],
      ['man', 'Vậy cả làng cùng sửa. Trống rách thì mình bịt lại.', 'Then the whole village will put it right. If the drum is torn, we mend it.']]
  },
  14: {
    task: ['Gom 4 món để bịt lại trống', 'Gather 4 things to mend the drum'],
    spots: { n: 4, look: 'gio', bits: [['Tấm da trâu của bác chài.', 'A buffalo hide from the fisherman.'], ['Cuộn dây mây của anh thợ săn.', 'A coil of rattan from the hunter.'], ['Bó đinh tre của thầy đồ.', 'A bundle of bamboo pegs from the scholar.'], ['Vòng đai sắt của chú thợ rèn. Đủ rồi!', 'An iron hoop from the blacksmith. That is everything!']] },
    start: [
      ['trong', 'Lõi gỗ Cụ Bần tui chuốt thành dùi rồi. Còn thiếu da, dây, đinh với đai.', 'I have carved the drumstick from Grandfather Bần\'s heartwood. We still need hide, rope, pegs and a hoop.'],
      ['ren', 'Dân làng đem đồ vô rừng, mà bị ma rượt nên rớt dọc đường hết rồi.', 'The villagers were bringing it all here, but ghosts chased them and they dropped it along the way.'],
      ['tu', 'Để tui đi nhặt. Mấy chú cứ lo cái trống.', 'I will fetch it. You take care of the drum.']],
    dawn: [
      ['', 'Đêm trước rằm. Cả làng ngồi quanh đống lửa bịt trống. Có một cái bóng cao lêu nghêu đứng ngoài rìa ánh sáng.', 'The eve of the full moon. The whole village sits around the fire mending the drum. A tall, crooked shadow waits at the edge of the light.'],
      ['babi', 'Mấy đứa nhỏ ngủ hết rồi. Cho ta... ngồi ké một chút.', 'The little ones are asleep. May I... sit with you for a while?'],
      ['be', 'Con chưa ngủ! Ông ngồi cạnh con nè!', 'I am not asleep! Come and sit next to me!'],
      ['tu', 'Mai là rằm. Tui xuống hang trước. Trống xong thì đánh, đừng chờ tui.', 'Tomorrow is the full moon. I will go down first. When the drum is ready, beat it. Do not wait for me.'],
      ['man', 'Không ai xuống đó một mình đâu bác.', 'Nobody is going down there alone, Uncle.']]
  },
  15: {
    task: ['Hạ Chằn Tinh trước khi nó nuốt trăng', 'Beat the Ogre King before it swallows the moon'],
    start: [
      ['', 'Đêm rằm. Rễ cuối cùng của Cụ Bần đứt.', 'The night of the full moon. The last of Grandfather Bần\'s roots snaps.'],
      ['chan', 'TRĂNG... CỦA TA!', 'THE MOON... IS MINE!'],
      ['chan', 'Ba kẻ gác ta đâu? Một lão vác bị rách. Một gốc cây mục. Một tên bỏ trốn.', 'Where are my three keepers? An old man with a torn sack. A rotten stump. And a deserter.'],
      ['tu', 'Tên bỏ trốn về rồi đây.', 'The deserter is back.']],
    relay: [
      { at: .66, hero: 'man', by: 'moc', say: [
        ['tu', 'Cái chân già này... không chịu nghe lời nữa rồi.', 'This old leg of mine... will not listen anymore.'],
        ['man', 'Bác gác đủ rồi, nghỉ đi. Tới phiên con!', 'You have kept your watch. Rest now. It is my turn!'],
        ['moc', 'Rễ ta... còn siết được một lần nữa!', 'My roots... can still hold it one more time!']] },
      { at: .33, hero: 'ti', by: 'babi', say: [
        ['chan', 'TA NUỐT TRĂNG! NUỐT CẢ TIẾNG TRỐNG! KHÔNG AI CÒN NHỚ GÌ HẾT!', 'I WILL SWALLOW THE MOON! I WILL SWALLOW THE DRUM! NO ONE WILL REMEMBER ANYTHING!'],
        ['ti', 'Chị Mận, đổi tay! Ông Ba Bị ơi!', 'Mận, swap with me! Sack Man, now!'],
        ['babi', 'Mười hai con mắt đang nhìn ngươi đó, Chằn Tinh. Vô bị!', 'Twelve eyes are watching you, Ogre King. Into the sack!']] }],
    dawn: [
      ['trong', 'Trống bịt xong rồi! Ai đánh đây? Bác Tư?', 'The drum is ready! Who will beat it? Tư?'],
      ['tu', 'Để bé Bi. Đứa nhỏ nhất đánh, thì tiếng trống sẽ còn được nhớ lâu nhất.', 'Let Little Bi do it. If the youngest strikes the drum, it will be remembered the longest.'],
      ['be', 'Tùng! Tùng! Tùng!', 'Boom! Boom! Boom!'],
      ['', 'Tiếng thứ nhất, rừng lặng yên. Tiếng thứ hai, nước chảy lại. Tiếng thứ ba, trăng tròn vành vạnh trên ngọn tràm.', 'At the first beat, the forest falls silent. At the second, the water flows again. At the third, the moon stands round and whole above the trees.'],
      ['chan', 'Rồi các ngươi... cũng sẽ... lại quên...', 'In time... you will... forget again...'],
      ['ti', 'Không đâu. Tụi tui kể cho nhau nghe rồi.', 'No, we won\'t. We have told each other the story.'],
      ['#', 'Rằm tháng sau', 'The next full moon'],
      ['nuoc', 'Mâm cơm sân đình rằm này dọn dư ra hai chén.', 'There are two extra bowls on the table in the yard this full moon.'],
      ['be', 'Một chén cho ông Ba Bị, một chén cho Cụ Bần!', 'One for the Sack Man and one for Grandfather Bần!'],
      ['ti', 'Ông ơi, sao ngoài kia vẫn còn ma trơi?', 'Sir, why are there still ghost flames out there?'],
      ['babi', 'Hồn đi lạc thôi con. Rằm nào cũng có. Con thắp đèn lên cho tụi nó thấy đường về.', 'Only lost souls, child. They come with every full moon. Light a lantern, so they can find their way home.'],
      ['', 'Từ đó, Làng Rằm không còn sợ đêm trăng. Và đêm nào cũng có người gác.', 'From then on, Rằm village no longer feared the moonlit nights. And every night, someone kept watch.']]
  }
};

// ---------- the run ----------
const tale = (n = G.night) => STORY[n], chapterOf = n => CHAPTERS.filter(c => c.from <= n).length - 1;
const storyMoods = () => Array.from({ length: LAST_NIGHT + 1 }, (_, n) => STORY[n]?.mood || null);
const storySaves = () => { try { return JSON.parse(store.get('storyAt')) || {}; } catch (e) { return {}; } }; // how each chapter was entered, so it can be played again
function startStory(i) { // chapter 0 is a fresh start, the others go on with what the player had when they first got there
  const saved = i ? storySaves()[i] : null; if (i && !saved) return;
  newRun(CHAPTERS[i].hero, { coins: perk('xu') * 10, ...saved, story: 1, night: CHAPTERS[i].from, diff: diffId, paid: 0, earned: 0, revived: 0 });
}
function storyHero() { // each chapter has its own hero, who takes over the gear and starts it rested
  const c = CHAPTERS[chapterOf(G.night)]; if (G.night !== c.from && G.hero === c.hero) return; G.hero = c.hero; G.p.hp = maxHp(); G.p.cd = 0;
}
function storyNight(opening) { // at the start of a night, once the map stands ready; opening: the usual line about the night
  const s = tale(), i = CHAPTERS.findIndex(c => c.from === G.night); if (i >= 0) store.set('storyAt', JSON.stringify({ ...storySaves(), [i]: saveData() }));
  G.spots = []; G.halfTold = G.dawnTold = G.relayed = 0; G.cast = [];
  if (s.spots) for (let k = 0; k < s.spots.n; k++) { let q = freeSpot(260); for (let j = 0; j < 30 && G.spots.some(o => dist(o, q) < 330); j++) q = freeSpot(260); G.spots.push({ x: q.x, y: q.y, t: 0, done: 0 }); }
  const go = () => toast(opening, 3200); if (G.heard) { G.heard = 0; afterCross(go); } else afterCross(() => talk(s.start, go));
}
const spotsLeft = () => G.story ? G.spots.filter(q => !q.done) : [];
const nextSpot = () => spotsLeft().sort((a, b) => dist(a, G.p) - dist(b, G.p))[0];
function storyRescue(id) { if (tale().saved) talk(tale().saved, () => toast(T(FOLK[id].n) + ': ' + T(FOLK[id].d), 3200)); if (!tale().spots) goalUp('chuyen'); }
function holdRescue(v) { // nobody is lost for good in the story: the monsters close in again and the clock restarts
  v.t = D().save; for (let i = 0; i < 3; i++) { const a = i / 3 * TAU, e = spawnFoe('troi', v.x + Math.cos(a) * 38, v.y + Math.sin(a) * 30, false); e.guard = 1; e.slot = a; v.guards.push(e); }
  toast(T(FOLK[v.id].n) + T([' vẫn đang kêu cứu, mau lên!', ' is still calling for help, hurry!']), 2800); sfx('goi');
}
function relayFloor(e) { // the last boss cannot be beaten before every hero had a turn
  const r = G.story && e === G.boss && tale().relay?.[G.relayed]; if (r) e.hp = Math.max(e.hp, e.max * r.at - 1);
}
function storyTick(dt) {
  if (mode !== 'play') return; const s = tale(), p = G.p, b = G.boss;
  for (const q of G.spots) if (!q.done && !G.over && dist(q, p) < 26) {
    q.t += dt; if (q.t < (s.spots.hold || 0)) { if (Math.random() < .3) puff(q.x + rand(-6, 6), q.y - 12, 'smoke', rand(2, 4), .6, 0, -22, '#cfe4e6'); continue; }
    q.done = 1; const n = G.spots.filter(o => o.done).length; burst(q.x, q.y - 10, ['#ffe07a', '#fffaea', '#ffb347'], 18, 100); ring(q.x, q.y - 8, 46, '#ffe07a'); sfx(s.spots.look === 'long' ? 'mo' : 'nhat'); toast(T(s.spots.bits[n - 1]), 3600); goalUp('chuyen');
  }
  if (b && !b.dead && !G.over) {
    if (s.half && !G.halfTold && b.hp < b.max / 2) { G.halfTold = 1; return talk(s.half); }
    const r = s.relay?.[G.relayed]; if (r && b.hp < b.max * r.at) {
      G.relayed++; return talk(r.say, () => { // the next hero steps in, fresh, while an old guardian holds the ogre
        G.hero = r.hero; padKey = ''; Object.assign(p, { hp: maxHp(), cd: 0, inv: 2, roll: 0, slow: 0 }); G.bombs += 2; G.warn = []; G.waves = []; b.stun = 4;
        burst(b.x, b.y - 14, r.by === 'moc' ? ['#8c5a43', '#36875a', '#93bf47'] : ['#e3bd6c', '#7b4a92', '#8fe0d2'], 40, 150); ring(b.x, b.y - 14, 70, r.by === 'moc' ? '#93bf47' : '#e3bd6c'); ring(p.x, p.y - 10, 60, '#8fe07a'); G.shake = 8; sfx(r.by);
        toast(T(WHO[r.hero]) + T([' vào trận, đầy máu! Chằn Tinh đang bị giữ, đánh mau!', ' steps in at full health! The Ogre King is held fast, strike now!']), 3200);
      });
    }
  }
  if (G.over && !G.dawnTold && G.day >= 1) { G.dawnTold = 1; talk(s.dawn); }
}

// ---------- scenes: the game stands still while people talk ----------
const TALK = { lines: null, i: 0, n: 0, wait: 0, done: null };
const nameOf = id => T(FOLK[id]?.n || BOSS_NAME[id] || WHO[id]), faceOf = (id, f = 0) => FOLK[id] ? A.npc(id, f) : FOES[id] ? A.foe(id, f) : A.hero(id, f);
function talk(lines, done) {
  Object.assign(TALK, { lines, i: 0, done: done || null }); mode = 'talk'; mouse.down = false; sticks.l = sticks.r = null; bladeHeld = false; for (const k in keys) keys[k] = 0;
  clearTimeout(toastT); $('toast').classList.remove('on'); for (const id of ['hint', 'goal', 'pause']) $(id).hidden = true; $('pads').classList.remove('on');
  for (const e of G.foes) e.hit = 0; const p = G.p, b = G.boss, here = new Set([G.hero, '', '#', pet(), 'trang', b && !b.dead ? b.k : '']), ids = [...new Set(lines.map(l => l[0]))].filter(id => !here.has(id)); let side = 0, large = b && !b.dead && b.x > p.x ? 1 : 0; // people gather around the hero, guardians further out and away from a living boss
  G.cast = ids.map(id => { const big = FOES[id]?.boss, k = big ? large++ : side++, x = p.x + (big ? (k % 2 ? -96 : 96) : (k % 2 ? -1 : 1) * (38 + (k >> 1) * 30)), y = p.y + (big ? -26 : (k >> 1) * 12 - 4); return { id, x: clamp(x, 40, WW - 40), y: clamp(y, 60, WH - 20) }; });
  showLine(); TALK.wait = .5; // whoever is in the middle of a fight should not skip the first line by accident
}
function showLine() {
  const [who, ...text] = TALK.lines[TALK.i], el = $('talk'), card = who === '#', last = TALK.i === TALK.lines.length - 1, how = PAD.on ? ` (${PAD.name(0)})` : '';
  TALK.n = calm || card ? 1e9 : 0; TALK.wait = .12; el.className = card ? 'card' : who ? '' : 'far';
  el.innerHTML = `${card ? '<canvas class="moon"></canvas>' : who ? '<canvas class="face"></canvas>' : ''}<div>${who && !card ? `<h3>${nameOf(who)}</h3>` : ''}<p></p></div><div class="row">${card ? '' : `<button data-talk="skip">${T(['Bỏ qua', 'Skip'])}</button>`}<button data-talk="next" class="go">${last ? T(['Xong', 'Done']) : T(['Tiếp', 'Next'])}${how}</button></div>`;
  const c = el.querySelector('canvas'); if (c) { const s = card ? A.moon(G.night) : faceOf(who); c.width = s.width; c.height = s.height; c.getContext('2d').drawImage(s, 0, 0); }
  TALK.text = T(text); el.querySelector('p').setAttribute('aria-label', TALK.text); el.hidden = false; typeLine(); sfx(FOES[who]?.boss ? who : 'bam', null, null, .5);
}
const typeLine = () => { const s = TALK.text, n = Math.min(s.length, Math.floor(TALK.n)); $('talk').querySelector('p').innerHTML = `<span>${s.slice(0, n)}</span><span class="wait">${s.slice(n)}</span>`; };
function talkTick(dt) { G.t += dt; TALK.wait -= dt; if (TALK.n < TALK.text.length) { TALK.n += dt * 55; typeLine(); } }
function nextLine() { // the first press finishes the line, the second goes on
  if (mode !== 'talk' || TALK.wait > 0) return; if (TALK.n < TALK.text.length) { TALK.n = 1e9; return typeLine(); }
  if (++TALK.i < TALK.lines.length) return showLine(); endTalk();
}
function endTalk() {
  if (mode !== 'talk') return; $('talk').hidden = true; G.cast = []; mode = 'play'; closePanel(); G.p.inv = Math.max(G.p.inv, 1); const f = TALK.done; TALK.done = null; f?.();
}

// ---------- drawing ----------
function storyList(list, see) { // adds people and things to what is drawn, sorted by depth with the rest
  const s = tale(), f = Math.floor(G.t * 2);
  for (const c of G.cast) list.push([c.y, () => { shadow(c.x, c.y, FOES[c.id] ? 22 : 9); flip(faceOf(c.id, f), c.x, c.y + 2, c.x > G.p.x); }]);
  for (const q of G.spots) if (see(q.x, q.y)) list.push([q.y, () => {
    const lamp = s.spots.look === 'long', k = s.spots.hold ? q.t / s.spots.hold : 0;
    if (lamp) { R(q.x - 1, q.y - 30, 2, 30, '#5b3831'); g.globalAlpha = q.done ? 1 : .55; g.drawImage(A.prop('long'), Math.round(q.x) - 7, Math.round(q.y) - 34); g.globalAlpha = 1; } else if (!q.done) { const up = Math.round(Math.sin(G.t * 4 + q.x) * 2) + 3; shadow(q.x, q.y + 2, 7); g.drawImage(A.item(s.spots.look), Math.round(q.x) - 12, Math.round(q.y) - 21 - up); }
    if (!q.done && k > 0) { R(q.x - 13, q.y - 44, 26, 4, A.OUT); R(q.x - 12, q.y - 43, 24 * Math.min(1, k), 2, '#ffe07a'); }
  }]);
}
const spotLights = (fn, x = 0) => { for (const q of G.spots) if (!q.done || tale().spots.look === 'long') fn(q.x, q.y - 14 - x, q.done ? 104 : 46 + Math.round(Math.sin(G.t * 4)) * 2, q.done ? '255,196,120' : '255,225,150'); };

// ---------- menus ----------
const storyCard = () => { // the big banner on the title screen
  const d = loadRun('story'), done = store.get('storyDone');
  return btn('tale', `<span class="scene">${pic('moon 15')}${CHAPTERS.map(c => pic('hero ' + c.hero)).join('')}</span><span class="words"><small>${T(['Chế độ cốt truyện', 'Story mode'])}</small><b>${T(TALE.n)}</b><span>${d ? T(['Bạn đang ở đêm ', 'You are on night ']) + d.night + T([' trên 15', ' of 15']) : done ? T(['Bạn đã xem hết truyện, chơi lại chương nào cũng được', 'You have finished the story, replay any chapter']) : T(['Bé Bi mất tích giữa đêm không trăng. Ba chương, mười lăm đêm.', 'Little Bi has vanished on a moonless night. Three chapters, fifteen nights.'])}</span><i>${d ? T(['Kể tiếp', 'Continue']) : done ? T(['Chọn chương', 'Choose a chapter']) : T(['Chơi cốt truyện', 'Play the story'])}</i></span>`, 'class="tale"');
};
function openStory() {
  mode = 'menu'; const at = storySaves(); show(() => {
    const d = loadRun('story'); return top_(`<h2>${T(TALE.n)}</h2>`) + `<p>${T(TALE.d)}</p>
<div class="cards">${CHAPTERS.map((c, i) => btn('tale ' + i, `${pic(`armed ${c.hero} ong`)}<h3>${T(['Chương ', 'Chapter '])}${i + 1}: ${T(c.n)}</h3><span>${T(c.d)}</span><span class="cost">${i && !at[i] ? T([`Mở khi tới đêm ${c.from}`, `Opens at night ${c.from}`]) : i || at[0] ? T(['Chơi từ đầu chương', 'Play from the start of the chapter']) : T(['Bắt đầu', 'Begin'])}</span>`, i && !at[i] ? 'disabled' : '')).join('')}</div>
<h3>${T(['Độ khó', 'Difficulty'])}</h3><div class="levels" role="group">${Object.entries(DIFF).map(([k, q]) => btn('diff ' + k, T(q.t), `aria-pressed="${k === diffId}"`)).join('')}</div>
<p>${T(['Thua thì chơi lại ngay đêm đó. Ván thường và kỷ lục của bạn giữ nguyên.', 'If you fall, you retry the same night. Your ordinary run and records are left alone.'])}</p>
<div class="row stick">${d ? btn('tale go', T([`Kể tiếp đêm ${d.night}`, `Continue night ${d.night}`]), 'class="go"') : btn('tale 0', T(['Bắt đầu', 'Begin']), 'class="go"')}${btn('menu', T(['Quay lại', 'Back']))}</div>`;
  });
}
function storyAct(v) {
  if (v == null) return openStory(); if (v === 'go') { const d = loadRun('story'); return d ? newRun(d.hero, d) : openStory(); }
  startStory(+v);
}
function storyFinish(win) {
  mode = 'end'; if (win) { store.set('story', ''); store.set('storyDone', '1'); } sfx(win ? 'thang' : 'thua');
  show(() => top_(`<h2>${win ? T(['Hết truyện', 'The end']) : T(['Bạn gục ở đêm ', 'You fell on night ']) + G.night}</h2>`) + `<p>${win ? T(['Lời hứa đêm rằm đã được giữ. Cảm ơn bạn đã gác cùng Làng Rằm.', 'The promise of the full moon has been kept. Thank you for keeping watch with Rằm village.']) : T(['Câu chuyện chưa dừng ở đây. Đứng dậy và gác lại đêm này.', 'The story does not end here. Get up and stand this watch again.'])}</p><p>${T(['Hạ ', 'Monsters beaten: '])}${G.kills}${T([' con quái', ''])}. ${T(['Chuỗi dài nhất: ', 'Longest streak: '])}${G.maxCombo}.</p><p class="oc big">${pic('item oc')}<b>+${G.earned}</b> ${T(['vỏ ốc', 'shells'])}</p>
<div class="row">${win ? '' : btn('cp', T(['Chơi lại đêm ', 'Retry night ']) + G.night, 'class="go"')}${btn('tale', T(['Chọn chương', 'Choose a chapter']), win ? 'class="go"' : '')}${homeBtn()}${btn('menu', T(['Về màn hình đầu', 'Back to title']))}</div>`);
}

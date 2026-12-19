/*
 * 这里是整份纪念日网页的“内容设置区”。
 * 日常只需要修改这个文件，不必改动动画代码。
 * 注意：文字两边的引号要保留；文件路径区分大小写。
 */
window.ANNIVERSARY_CONFIG = {
  // 改成你们的信息。日期格式必须是 YYYY-MM-DD。
  couple: {
    nameA: "木木",
    nameB: "惠惠",
    startDate: "2025-11-13",
    anniversaryDate: "2026-12-20"
  },

  // 把喜欢的音乐放进 assets/music/，再把下面的文件名改成你的文件名。
  // 支持 mp3、wav、ogg；推荐使用 mp3。留空 "" 就不播放音乐。
  musicFile: "assets/music/锦零+-+世界上的另一个我+[mqms2].ogg",
  musicVolume: 0.32,

  // 回忆录：替换 assets 里的文件即可，也可以增加一项（记得每项后加逗号）。
  // type 只能是 photo、gif 或 video。
  memories: [
    { type: "photo", src: "assets/photos/_cgi-bin_mmwebwx-bin_webwxgetmsgimg__&MsgID=1458270673203052757&skey=@crypt_5fd6ca87_4c714cf50469e41027508d344ab21e22&mmweb_appid=wx_webfilehelper.jpg", date: "2025.11.13", title: "故事开始的那一天", caption: "那天的我很紧张，而你笑温柔的回答，我记了很久。" },
    { type: "photo", src: "assets/photos/_cgi-bin_mmwebwx-bin_webwxgetmsgimg__&MsgID=117713045223577421&skey=@crypt_5fd6ca87_4c714cf50469e41027508d344ab21e22&mmweb_appid=wx_webfilehelper.jpg", date: "2026.12.07", title: "一起煲电话粥", caption: "打不完的电话，也说了许多废话，还是很开心。" },
    { type: "photo", src: "assets/photos/_cgi-bin_mmwebwx-bin_webwxgetmsgimg__&MsgID=2007824771709126886&skey=@crypt_5fd6ca87_4c714cf50469e41027508d344ab21e22&mmweb_appid=wx_webfilehelper.jpg", date: "2026.10.11", title: "普通又闪亮的一天", caption: "原来幸福不是特别的一天，而是有你的每一天。" },
    { type: "gif", src: "assets/gifs/DOUYIN_LP_1765722170580.gif", date: "OUR LITTLE MOMENT", title: "把心动循环播放", caption: "我被你的心击中了，爱你呀" },
    { type: "video", src: "assets/videos/871727343.mp4", poster: "assets/photos/_cgi-bin_mmwebwx-bin_webwxgetmsgimg__&MsgID=444981252490340748&skey=@crypt_5fd6ca87_e90211cb8f5f772e75769b6860f48b6e&mmweb_appid=wx_webfilehelper.jpg", date: "A LITTLE FILM OF US", title: "值得珍藏的一小段", caption: "希望我们以后还有很多个百天" }
  ],

  // 最后一封信：在这里写你自己的内容。
  // \n 表示换行；用 \n\n 表示空一行、开始新的一段。
  letter: {
    title: "写给我最亲爱的你（尤妍惠）：",
    body: "见字如晤，展信舒颜。\n\n我亲爱的惠惠姐宝，你好呀！这是我第一次给你写信，刚好也是我们认识并成为朋友的第一年。\n\n 其实我从来没有想过我会认识国外的人，并和她成为朋友，这明明只出现在我以前的学过的英语书里面，两个异国的人通过写信成为朋友，也就是笔友，所以我觉得应该写一封信给你。\n\n明明有好多话想说，担当我真正开始写的时候却又不知道说啥了，接下来我说的话可能语句不通，也可能碎碎念，面对你我总觉得许多话都道不尽，但我想尽力把我想说的话说完。\n\n 怎么说呢还是很感谢林屿的，没有他也就没有我们第一次一起打游戏，第一次抖音互关，也庆幸自己当时勇敢了一回，向你发出了我们的第一条聊天记录，然后也就有了我们接下来的故事，有了我们的第一个30天、100天、200天、300天、到现在的365天，也就是我们的一周年。\n\n在慢慢的相处当中，我发现我们拥有许多的共同点，性格也是那么的相似，就像是地球上的另一个“我”，每次和你聊天都很开心，我并不是一个分享欲特别重的人，但碰上你，我会不自觉的想向你分享我的日常，并且乐在其中。你陪我一起聊天，听我述说日常琐碎，这每一样都令我快乐无比，还记得我跟你说过吗，遇见你之前，看到别人每天都有信息和朋友发，自己却拿着手机看着空白的消息框尴尬，你和我说可以给你发消息，什么都可以跟你说，那一刻我真的很幸福，也无比的感谢自己用一刻的勇敢换来了你如此之好的朋友。\n\n写到这又不知道说什么了，明明就还有很多话，不过没关系的对吧，毕竟我们的未来还很长，我们还要当很久很久的好朋友啊，总有一天我要在现实中和你见一次面，见一见这位令我牵肠挂肚的好朋友呀，也希望现实中的我们能够合得来，不过我确信我们会一直当好朋友的。\n\n 好啦，就写到这吧，这是我给你的第一封信，但绝不会是最后一封信，没说完的话就留到下一次的信里吧，这样我们也就永远有话聊，永远有话说，爱你呀我最最最最最亲爱的惠惠姐宝，最后的最后祝我们一周年快乐呀！爱你呦ᶫᵒᵛᵉᵧₒᵤ ",
    signature: "木木",
    postscript: "P.S. 下一年的愿望，还是和你一起，把普通的日子过得闪闪发光。"
  }
};

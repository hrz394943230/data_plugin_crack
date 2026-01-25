console.log("meta.js loaded");

const unLoginFields = ["授权设置", "钉钉设置"];

const fieldsForm = [
	{
		groupName: "授权设置",
		keys: [
			{ key: "cozeToken", label: "授权码", default: "", placeholder: "请填写" },
		],
	},
	// {
	// 	groupName: "飞书设置",
	// 	keys: [
	// 		{ key: "appId", label: "appId", default: "", placeholder: "请填写" },
	// 		{
	// 			key: "feishuLink",
	// 			label: "多维表链接",
	// 			default: "",
	// 			placeholder: "请填写您的飞书多维表链接",
	// 		},
	// 	],
	// },
	{
		groupName: "钉钉设置",
		keys: [
			{
				key: "appKey",
				label: "appKey",
				default: "",
				placeholder: "请填写",
			},
			{
				key: "dingdingLink",
				label: "多维表链接",
				default: "",
				placeholder: "请填写您的钉钉多维表链接",
			},
		],
	},
	{
		groupName: "淘宝设置",
		keys: [
			{ key: "tbSearchListNum", label: "搜索列表数", default: 50 },
			{ key: "tbCommentNum", label: "最大评论数", default: 100 },
			// { key: "tbAskNum", label: "最大问大家数", default: 50 },
		],
	},
	{
		groupName: "聊天记录设置",
		keys: [
			{
				key: "tbAssistants",
				label: "客服账号",
				default: "",
				placeholder: "多个客服账号请用,(英文逗号)隔开",
			},
			{
				key: "tbPastDay",
				label: "抓取过去几天数据",
				default: 1,
				placeholder: "最大不超过7",
			},
			{
				key: "tbCustomerNum",
				label: "客服最大顾客数",
				default: "",
				placeholder: "每个客服最多抓取顾客数量",
			},
			// { key: "tbAskNum", label: "最大问大家数", default: 50 },
		],
	},
	{
		groupName: "京东聊天记录设置",
		keys: [
			{
				key: "jdAssistants",
				label: "京东客服账号",
				default: "",
				placeholder: "多个客服账号请用,(英文逗号)隔开",
			},
			{
				key: "jdPastDay",
				label: "京东抓取过去几天数据",
				default: 1,
				placeholder: "最大不超过13个月",
			},
			{
				key: "jdCustomerNum",
				label: "京东客服最大顾客数",
				default: "",
				placeholder: "每个客服最多抓取顾客数量",
			},
		],
	},
	// {
	// 	groupName: "京东设置",
	// 	keys: [
	// 		{ key: "jdSearchListNum", label: "搜索列表数", default: 50 },
	// 		{ key: "jdCommentNum", label: "最大评论数", default: 100 },
	// 	],
	// },
	{
		groupName: "小红书设置",
		keys: [
			{ key: "xhsSearchListNum", label: "搜索列表数", default: 50 },
			{ key: "xhsCommentNum", label: "最大评论数", default: 100 },
			{ key: "xhsUserNoteNum", label: "最大用户笔记数", default: 100 },
		],
	},
	{
		groupName: "抖音设置",
		keys: [
			{ key: "dySearchListNum", label: "搜索列表数", default: 50 },
			{ key: "dyCommentNum", label: "最大评论数", default: 100 },
			{ key: "dyVideoNum", label: "最大用户视频数", default: 100 },
		],
	},
	{
		groupName: "生意参谋设置",
		keys: [
			{ key: "sycmRankNum", label: "搜索关键词页数", default: 5 },
			{ key: "sycmAnalysisNum", label: "二级搜索页数", default: 5 },
		],
	},
];

async function scrapeQnMessage() {
	console.log("开始扫描聊天记录");
	const searchBtn = document.querySelector(".next-btn");
	let category = "";
	const categoryNode = document.querySelector(".short-name");
	if (categoryNode.parentNode) {
		category = categoryNode.parentNode.getAttribute("title").trim();
	}
	if (!category) {
		category = categoryNode.textContent.trim();
	}
	console.log("当前分类:", category);
	await new Promise((resolve) => setTimeout(resolve, 1000)); // Wait for page to load
	waitForElement(".oui-date-picker-particle-button");
	const dateContainer = document.querySelector(
		".oui-date-picker-particle-button",
	);
	const btns = dateContainer.querySelectorAll("button");
	const targetDate = "30天";
	if (btns.length > 0) {
		for (let j = 0; j < btns.length; j++) {
			if (btns[j].innerText.includes(targetDate)) {
				btns[j].click();
				console.log("选择时间范围:", targetDate);
				break;
			}
		}
	}
	await new Promise((resolve) => setTimeout(resolve, 4000)); // Wait for page to load
	const keywordList = [];
	await scrapePages(keywordList);
	console.log("关键词数据抓取完成");
	return {
		category,
		list: keywordList,
	};
}

function getTargetTable(node = "thead") {
	const target = document
		.querySelectorAll(".ant-table-body")[0]
		.querySelector("table");
	return target.querySelector(node) || null;
}

// 判断是否还有可以获取的内容
let lastTableContent = "";
async function scrapePages(keywordList, maxPageNum = 5) {
	const appInfo = await chrome.runtime.sendMessage({
		action: "getAppInfo",
	});
	const pageSelector = document.querySelector(".ant-pagination");
	if (!pageSelector) {
		return;
	}
	maxPageNum = Math.min(maxPageNum, appInfo.sycmRankNum);
	const nextPageButton = pageSelector.querySelector("li.ant-pagination-next");
	// const pagesNode = pageSelector.querySelectorAll("li.ant-pagination-item");
	let activePageNode = pageSelector.querySelector(
		"li.ant-pagination-item-active",
	);
	let curPageNum = activePageNode
		? Number(activePageNode.textContent.trim())
		: 1;
	console.log("当前选中页码", curPageNum);
	const pageItem = pageSelector.querySelectorAll("li.ant-pagination-item");
	const tableMaxNum = Array.from(pageItem).pop().textContent;
	maxPageNum = Math.min(maxPageNum, Number(tableMaxNum) - curPageNum + 1);
	// 获取当前页
	await getPageData(keywordList);
	await new Promise((resolve) => setTimeout(resolve, 1000));
	for (let i = 1; i < maxPageNum; i++) {
		chrome.runtime.sendMessage({
			from: "sycm",
			action: "updateStatus",
			status: `正在读取第 ${i + curPageNum} 页数据……`,
		});
		nextPageButton.click();
		await new Promise((resolve) => {
			let timeout = 20;
			let timer = setInterval(() => {
				if (
					timeout == 0 ||
					lastTableContent !==
						JSON.stringify(getTargetTable("tbody")?.innerHTML)
				) {
					clearInterval(timer);
					timer = null;
					timeout = 20;
					waitForRenderComplete2().then(() => {
						resolve(getPageData(keywordList));
					});
				}
				--timeout;
			}, 1000);
		});
	}
}

const columns = [
	{
		prop: "sort",
		label: "排名",
	},
	{
		prop: "keyword",
		label: "关键词",
	},
	{
		prop: "searchPopularity",
		label: "搜索人气",
	},
	{
		prop: "clickRate",
		label: "点击率",
	},
	{
		prop: "payConversionRate",
		label: "支付转化率",
	},
];

async function getPageData(result) {
	lastTableContent = JSON.stringify(getTargetTable("tbody")?.innerHTML);
	let trList = Array.from(getTargetTable("tbody").getElementsByTagName("tr")); // .slice(0,20)
	for (let i = 0; i < trList.length; i++) {
		const tempTR = trList[i];
		// 排除子项下方操作项，并且不包含合计项
		const trInfo = Array.from(tempTR.children).map((item) => {
			// 双引号使其表内换行 innerText 可以保留换行
			// \uE000-\uF8FF 替换一些图标
			return item.innerText.replace(/[\uE000-\uF8FF]/g, "").trim();
		});
		const curTr = {};
		for (let j = 0; j < columns.length; j++) {
			curTr[columns[j].prop] = trInfo[j] || "";
		}
		result.push(curTr);
	}
}

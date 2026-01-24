async function scrapeQnMessage() {
	console.log("开始扫描聊天记录");
	// const iframeContainer = document.querySelector(
	// 	'iframe[src*="market.m.taobao"]',
	// );
	// const targetIframe = iframeContainer
	// 	? iframeContainer.contentDocument || iframeContainer.contentWindow.document
	// 	: null;
	// console.log("targetIframe", targetIframe);
	// if (!targetIframe) {
	// 	console.log("未找到聊天记录页面，请确认当前页面是否正确");
	// 	return;
	// }
	const accountInputEle = getTargetElement(
		document,
		"span.employeesAccount input",
	);
	if (accountInputEle) {
		accountInputEle.click();
		await new Promise((resolve) => setTimeout(resolve, 500));
		accountInputEle.setAttribute("value", "小彩");
		accountInputEle.value = "小彩";
		await new Promise((resolve) => setTimeout(resolve, 1000));
		accountInputEle.blur();
	}
	console.log("当前查询账号:", accountInputEle?.value);
	const searchBtn = getTargetElement(document, ".next-btn"); // 查询按钮
	await new Promise((resolve) => setTimeout(resolve, 1500));
	console.log("searchBtn", searchBtn);
	if (searchBtn) {
		console.log("点击查询按钮");
		searchBtn.click();
	}
	console.log("当前查询账号:", accountInputEle.value);
	await waitForRenderComplete2(document, ".message-list-right"); // Wait for page to load
	let messageListContainer = document.querySelector(".message-list"); // 消息列表容器
	if (!messageListContainer) {
		console.log("未找到聊天记录页面元素，请确认当前页面是否正确");
		return;
	}
	// 顾客列表
	await waitForRenderComplete2(messageListContainer, ".results-list");

	const results = await scrapeMessageList(messageListContainer);

	await new Promise((resolve) => setTimeout(resolve, 2000)); // Wait for page to load
	return {
		list: results,
	};
}

async function scrapeMessageList(messageListContainer) {
	console.log("开始抓取聊天数据");
	const customList = messageListContainer.querySelectorAll(".results-list");
	const tempData = {};
	for (let i = 0; i < 3; i++) {
		const currentCustom = customList[i];
		const messageListRight = document.querySelector(".message-list-right");
		if (!currentCustom.classList.contains("results-list-active")) {
			currentCustom.click();
			currentCustom.scrollIntoView({ behavior: "smooth", block: "center" });
		}
		const customer = currentCustom.innerText.trim();
		console.log(`准备抓取 ${customer} 客户数据:`);
		messageListRight.scrollTo(0, 0, "smooth");
		console.log(`重制聊天容器滑动条:`);
		await new Promise((resolve) => setTimeout(resolve, 2000)); // Wait for page to load
		const existData = await waitForRenderComplete2(
			currentCustom,
			'div[class*="_chatWrap_"]',
		);
		if (!existData) {
			console.log(`未捕获到聊天数据:`);
			return [];
		}
		console.log(`准备滚动加载:`);
		await loadAllMessage(messageListRight);
		console.log("滚动加载完成，开始抓取数据");
		await new Promise((resolve) => setTimeout(resolve, 1000));
		const messageNodes = messageListRight.childNodes;
		const messages = [];
		for (let j = 0; j < messageNodes.length; j++) {
			const msgNode = messageNodes[j];
			if (!msgNode.querySelector('div[class*="_chatWrap_"]')) continue; // Skip non-element nodes
			const date = getTargetElementText(msgNode, 'div[class*="_groupTime_"]');
			const groupMessageList = msgNode.querySelectorAll(
				'div[class*="_chatWrap_"]',
			);
			Array.from(groupMessageList).forEach((messageItem, index) => {
				const itemInfo = getMessageContent(messageItem);
				messages.push({
					...itemInfo,
					date,
					customer,
				});
			});
		}
		console.log(`抓取到 ${customer} 客户 ${messages.length} 条聊天记录`);
		tempData[customer] = messages;
	}
	console.log("聊天数据抓取完成");
	console.log(tempData);
	return tempData;
}

async function loadAllMessage(node, maxTime = 5) {
	return new Promise((resolve) => {
		console.log("尝试滚动加载");
		let lastScrollTop = 0;
		let scrollCount = 0;
		const accumulateHeight = node.clientHeight || node.offsetHeight;
		const interval = setInterval(() => {
			console.log(`第 ${scrollCount} 次判断`);
			if (scrollCount >= maxTime) {
				clearInterval(interval);
				resolve();
			} else if (
				node.scrollTop &&
				Math.abs(node.scrollTop - lastScrollTop) < 10
			) {
				scrollCount++;
				return;
			}
			console.log("当前滚动位置:", node.scrollTop);
			lastScrollTop = node.scrollTop;
			// node.scrollTo(0, node.scrollHeight - 10 * Math.random(), "smooth");
			node.scrollTo(
				0,
				node.scrollTop + accumulateHeight - 10 * Math.random(),
				"smooth",
			);
			scrollCount++;
			maxTime++;
		}, 2000);
	});
}

function getMessageContent(node) {
	const time = getTargetElementText(node, '[class*="_chatTime_"]');
	const sender = getTargetElementText(node, '[class*="_chatName_"]');
	const text = getTargetElementText(node, '[class*="_chatTextLeft_"]');
	const img =
		getTargetElement(node, '[class*="_chartTextContent_"]')
			?.querySelector("img")
			?.getAttribute("src") || null;
	return { time, sender, text, img };
}

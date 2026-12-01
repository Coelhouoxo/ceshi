/* Miu connection packages are app data, separate from MCP's wire protocol. */
(function(root){
 'use strict';
 const APPLICATION='miu-small-phone',SCHEMA='mcp.connection-package',REVISION=1;
 const environments=new Set(['remote','ios','android','termux']);
 function endpoint(value){if(typeof value!=='string'||value.length>4096)throw Error('连接地址不正确');const u=new URL(value);if(u.protocol!=='https:'&&!(u.protocol==='http:'&&['localhost','127.0.0.1'].includes(u.hostname)))throw Error('连接需要 HTTPS 地址');if(u.username||u.password||u.hash)throw Error('连接地址不能包含账号、密码或片段');return u.href;}
 function title(value){if(typeof value!=='string'||!value.trim()||value.trim().length>60)throw Error('连接名称不正确');return value.trim();}
 function encode(services,now=new Date()){
  if(!Array.isArray(services)||services.length>50)throw Error('连接数量超出配置包范围');
  const connections=services.map(s=>{const address=endpoint(s.url),u=new URL(address);if([...u.searchParams.keys()].some(k=>/token|secret|password|api.?key|authorization/i.test(k)))throw Error('连接地址含鉴权参数，请改用 Token 字段后再导出');return {displayName:title(s.name),environment:environments.has(s.platform)?s.platform:'remote',transport:{type:'streamable-http',endpoint:address},reconnect:s.autoConnect===false?'manual':'automatic'};});
  return {application:APPLICATION,schema:SCHEMA,revision:REVISION,createdAt:now.toISOString(),payload:{connections}};
 }
 function decode(bundle){
  if(!bundle||bundle.application!==APPLICATION||bundle.schema!==SCHEMA||bundle.revision!==REVISION||!Array.isArray(bundle.payload?.connections))throw Error('请选择由本小手机导出的 Miu MCP 配置包');
  if(bundle.payload.connections.length>50)throw Error('配置包最多包含 50 个连接');
  return bundle.payload.connections.map(c=>{if(!c||c.transport?.type!=='streamable-http'||!environments.has(c.environment)||!['automatic','manual'].includes(c.reconnect))throw Error('配置包中的连接格式不正确');return {name:title(c.displayName),url:endpoint(c.transport.endpoint),platform:c.environment,autoConnect:c.reconnect==='automatic'};});
 }
 function identity(connection){return endpoint(connection.url)+"\n"+(environments.has(connection.platform)?connection.platform:"remote");}
 function unique(existing,incoming){const seen=new Set(existing.map(identity));return incoming.filter(c=>{const key=identity(c);if(seen.has(key))return false;seen.add(key);return true;});}
 const api={encode,decode,identity,unique,application:APPLICATION,schema:SCHEMA,revision:REVISION};root.MiuMCPPackage=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
